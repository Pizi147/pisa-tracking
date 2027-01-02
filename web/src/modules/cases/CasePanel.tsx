import { createPortal } from 'react-dom';
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { DongQuyChe, HienLaiPanel, KhungTrongThe, Truong, traLaiO, useBaoDangSua, useNhap } from '../../ui/KhungPanel.tsx';
import { NguoiAnh } from '../../ui/AnhNguoi.tsx';
import { TheoDoiDauViec } from '../../ui/KhoiPtHan.tsx';
import { Han } from '../../ui/Han.tsx';
import { NhatKyPa } from './FormPa.tsx';
import { Link } from 'react-router-dom';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { ngheNhapPa } from '../../lib/nhapPa.ts';
import { ApiError, api, invalidate, lamMoiHoSoEm } from '../../lib/api.ts';
import { chuKhoiPhucCaseMo, hoanTacXoa } from '../../lib/thungRac.ts';
import { useSession } from '../../lib/session.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { OTrong, Nhan } from '../../ui/Nhan.tsx';
import { LinkLuot, NhanTamDung, type LuotCase } from './SkillBoard.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { fmtBand, skillLabel } from '../../lib/format.ts';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { O_TRONG,
  FOLLOWUP_OUTCOMES, INTERVENTION_KIND_LABEL, chuPhanBietPa, conPaTuChoi, paCanThay, tomPaCase, ttBuocPa, KHAC_TOI_THIEU, LY_DO_KET_THUC_PA_TOI_THIEU, CHU_TOI_THIEU_CASE, NEXT_STEP_LABEL, CASE_OUTCOME_TONE, OUTCOME_TONE, TRAN_CHU, TEN_PA_TOI_DA, MAU_KET_QUA_PA, MAU_MO_TA_CASE, MAU_NOI_DUNG_PA, chuMotDong, chuThat, tachMau, abBuoi, type Mau, type DongBai,
  chuAiLamDuoc, chuKhoangPa, coNguoiDay, datLaiNguoi, deadlineView, moTaPa, tenKhac, dongPhuPa, giaTriCuaPa, issuesForTopic, laKhac, laPaMacDinh, loiFormPa, nhanNguoiDay, nutDongPa, paCuoiHoanThanh, outcomeLabelFor,
  kyGhiKetQua, moGhiKqTu, tenMon, thanSuaPa, toiKyGhi, tuanLich,
  type GiaTriPa, type TrangThai,
} from '@shared/domain/index.ts';
import { DongXinYKien } from './DongXinYKien.tsx';
import { DongBuoiTutor, coTraLoiTutor, tungBuoi } from './BuoiTutorO.tsx';
import { CHU_VIEC, docDiemChot, duLyDoBuoc, kieuDiemCua, loiLyDoBo, nhanThe } from '@shared/domain/index.ts';
import { OLyDoBo, useDongLyDo } from '../../ui/OLyDoBo.tsx';
import type { BuoiTutor, DongDiem, PaKy, TheYeuCauDto } from '@shared/domain/index.ts';
import type { CaseLuot } from '../yThuc/kieu.ts';
import { nhatKyPa, ngay, ngayNgan, ngayTheoGioVN, quyCheMoTaCase, quyCheXacNhanS } from '@shared/domain/index.ts';
import { LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { FormDoiPa, useDoiPa } from './DoiPa.tsx';
import { BangMau, BaoHoanTac, BaoHoanTacCase, BaoHoanTacPa, CanLam, NUT_MO, NutChu, TruongDoc, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { KhoiChonPa, chiXacNhanPa, dongSosMoi, tenPa as tenDauPa, type ODaChon } from '../yThuc/KhoiChonPa.tsx';
import { BuocPaXacNhan, KhongTheoDoiForm, XacNhanCasePanel, XacNhanPaPanel, ketQuaGanNhat, type PaQuyChe } from '../yThuc/CaseSosControls.tsx';
import { GhiKetQuaPanel, NhapDoCuaCase, SuaKetQuaPanel, type NhapDo } from './CapNhatTuan.tsx';
import { HoanThanhCasePanel, ThemPaPanel, type ChotVuaGhi } from './ThaoTacCase.tsx';
import { ChonNhom } from '../fasttrack/NhanXet.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { KyNangMau, OMau } from '../../ui/OMau.tsx';
import { TheYeuCau } from '../duyet/TheYeuCau.tsx';
import { BaoLuuCase, DaDoi, DaiDaXoa, GiaTriSua, LyDoChan, NutXoa, OGoTuLuu, XungDotCase, gioLuu, xungDotCase, type BanCaseMoi } from './TaiCho.tsx';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { ChuDich, NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { HangAnh, laTepDong, useAnhO, type TepO } from '../../ui/HangAnh.tsx';
import { NutKhanDong } from '../../ui/NutKhanDong.tsx';
import { chuViDoi, DongDoiGv, KhoiBanGiao, type BanGiaoCase, type ViDoi } from './BanGiaoCase.tsx';

import { BinhLuanViec } from '../congViec/BinhLuanViec.tsx';
import { useTimNguoi } from '../congViec/KhoiGiaoViec.tsx';
import { GhiVaoLtCu } from '../students/hoSo/loTrinhCu.tsx';
import { NutXemThem } from '../../ui/PhanTrang.tsx';
/**
 * MỘT VẤN ĐỀ HỌC VỤ (PR-UX3, N-4, mockup 15 §3) — kể theo hai câu người đọc cần: VẤN ĐỀ gì, và ĐÃ LÀM GÌ (các PA, mỗi PA một
 * thẻ; kết quả các tuần trước ở "Lịch sử cập nhật" thu gọn).
 *
 * Phần THÂN (`ThanCase`) dùng chung cho mọi lối vào: ngăn Case (`NganCase`, một panel đổi nội dung theo `view`) — cả trang riêng
 * `/hoc-thuat/case/:id` (`CaseRoutePage`) cũng mở ngăn này. Các thao tác (Ghi kết quả · Thêm PA · Hoàn thành · Trả lời)
 * KHÔNG còn hộp thoại đè lên ngăn — ngăn Case đổi nội dung và có dòng "← Case Listening" để về.
 */

/** Khối `boTro` như `GET /cases/:id` trả (xem `BoTroDto` ở máy chủ) — chỉ các trường giao diện cần. */
export type BoTro = {
  nhom: string; buoiMoiTuan: number; chung: boolean;
  mon: { caseId: number; mon: string; tenMon: string }[];
};

export type CaseDetail = {
  id: number; originKind: string;
  /** SV-NX-CASE: mốc phiên bản (409 khi Case vừa đổi) — Sửa Case · Mô tả Case. */
  capNhatLuc?: string | null;
  /** Còn thiếu gì để hoàn thành case. Rỗng = đủ điều kiện đóng (mục 7.7 [5]). */
  closeBlockers: string[];
  /** Đợt 62b (N539 ⑥): kết quả PA đã xoá mà người xem khôi phục được. */
  ketQuaDaXoa?: { thungRacId: number; paId: number; ngay: string }[];
  /** N157: lý do khi Case đủ 3 PA đang chạy (nút + Thêm PA tắt) — null = thêm được. */
  themPaChan?: string | null;
  paChay?: { n: number; toiDa: number };
  /** PR-SOS (K3-09): `an` = ẩn nút Hoàn thành (PA theo quy chế chưa khép), `dong` = câu mờ thay nút. */
  hoanThanh?: { an: boolean; dong: string | null; ly_do: string[] } | null;
  /** PR-SOS: trạng thái Case SOS, tên ba phần, MỘT nhãn + MỘT việc tiếp, thẻ Không cần theo dõi đang chờ. */
  sos?: { fromSos: boolean; hasCause: boolean; awaitingCause: boolean; dueOn: string | null;
    /** OV-12c: Case MT (nguyên nhân = nhận xét của bài) · Case MT cũ bài chưa nhận xét. */
    laMt?: boolean; choNhanXet?: boolean;
    /** OV-13a (Q2): Case tạm — lượt chưa chốt SOS. */
    tam?: boolean;
    choDuyetKhongTheoDoi: { hanDuyet: string | null } | null; coPaChoXacNhan: boolean } | null;
  tenSos?: { mt: number | null; giua: string; sos: number | null; kck?: boolean } | null;
  /** PR-LT2a: khối PA Bổ trợ Giữa khoá (nhóm, môn) — null nếu Case không có PA bổ trợ. */
  boTro?: BoTro | null;
  trangThaiV4?: { k: string; t: TrangThai; chu: string; han: string | null };
  /** PR-VAI-b (T65): em đang Tạm dừng → ngày dừng; "quá hạn" thành nhãn vàng. */
  tamDungTu?: string | null;
  /** E2 (mockup v33): HV đang SOS — việc chính đang mở (máy chủ `tomChaSosCuaHv`, một câu). */
  sosCha?: { attemptId: number; attemptNo: number; tuan: string | null; sos: number | null; xong: number; tong: number;
    /** XM #2660 (e2): Case của lượt theo kỹ năng — hàng chip đổi Case trong panel. */ cases?: Pick<CaseLuot, 'id' | 'kyNang' | 'trangThai' | 'choKq'>[] } | null;
  viecTiep?: { chu: string; loaiHan: string | null; han: string | null; ky?: PaKy; paId?: number } | null;
  /** L53: Khẩn của việc tiếp (khoá dòng /my-work) — panel mở ngoài Công việc dùng (`useKhanViec`). */
  khanViec?: { khoa: string; nhom: string; khan: boolean; duoc: boolean } | null;
  yeuCauCase?: any;
  /** Đợt 54: thẻ xin Chốt Case đang chờ Head. */
  yeuCauKetThuc?: any;
  /** N560 ⑧: Head từ chối lần xin Chốt Case mới nhất; `dien` = nội dung đã gửi để sửa rồi gửi lại (null = Case đã đổi). */
  tuChoiKetThuc?: { lyDo: string | null; nguoi: string | null; dien: { outcome: string; note: string; diem: DongDiem[] | null } | null } | null;
  topic?: string | null;
  student: { id: number; code: string; name: string; status: string; phuHuynh?: { parentName: string | null; parentRelation: string | null; parentPhone: string | null } } | null;
  cycle: { id: number; seq: number; route: string | null; target_score: number | null } | null;
  classId: number | null; attemptId: number | null; attemptNo: number | null;
  /** VIEW-CASE-LUOT: lượt của Case — chip lượt đầu khối Case là link tới trang lượt. */
  luot?: LuotCase | null;
  /** PR-49 ③: lượt có việc Phối hợp (tuyến `phoi_hop`) — chỉ khi đó Ngăn Case đọc Tuyến. */
  coTuyenPhoiHop?: boolean;
  /** Đợt 62b (N539 ⑤): HV vắng MT kế của kỹ năng này, chưa có điểm mới. */
  vangMt?: boolean;
  sosLevel: number | null; urgency: string | null;
  summary: string | null; headline: string; detectedAt: string; reportedBy: string | null;
  status: string; disposition: string | null; dispositionNote: string | null; closedAt: string | null;
  /** Tên Case tự sinh theo mốc mới nhất, ví dụ "MT2 - Listening dưới kỳ vọng". */
  title: string | null;
  /** Hạng mục — đơn vị của Case từ vòng 4. */
  category: string | null; categoryLabel: string | null;
  /** Mã chương trình lộ trình Case (MH2). */
  chuongTrinh?: string | null;
  /** Người phụ trách chính (mục 2.3) · R1-NO-CU (D17): nút "Đổi người…" — quyền + ứng viên do máy chủ tính. */
  ownerUserId?: number | null; owner?: string | null;
  doiChu?: { duoc: boolean; ungVien: { id: number; ten: string | null }[]; branchId: number | null };
  /** Case mở song song có chủ ý với một Case khác cùng hạng mục. */
  parallel: boolean;
  /** Lớp chấm điểm đạt/tổng (Normal) hay band 0–9 (Fast Track). */
  ratio: boolean;
  /** Các hạng mục hợp lệ để ghi điểm giáo viên tự chấm. */
  categories: { code: string; label: string }[];
  note: string | null;
  /** Hạn BÁO KẾT QUẢ của cả Case — khác hạn ghi kết quả từng phương án. */
  followUntil: string | null; followOverdue: boolean;
  /** Kết quả chung đã chốt. */
  outcome: string | null; outcomeLabel: string | null;
  outcomeNote: string | null; outcomeDecision: string | null; outcomeAt: string | null;
  /** N547 ③: điểm giáo viên ghi lúc chốt. */
  diemChot?: DongDiem[] | null;
  /** Case bị PR-LT tự đóng khi em chuyển khỏi lớp/khoá (S16/S17) — không phải GV kết luận. */
  systemCloseReason?: string | null; systemCloseLabel: string | null;
  /** Mọi phương án đã có kết quả chưa — điều kiện để chốt kết quả chung. */
  canFinish: boolean;
  /** Các mốc trong vòng đời case. Giao diện xếp MỚI NHẤT LÊN ĐẦU (mục 4.3). */
  milestones: any[];
  issues: any[]; interventions: any[]; followups: any[]; history: any[];
  /** N636: các lần xin xoá Case có lý do, mới trước. */ xinXoa?: Pick<TheYeuCauDto, 'id' | 'taoLuc' | 'nguoiXin' | 'lyDo' | 'trangThai' | 'tuDuyet' | 'nguoiDuyet' | 'lyDoDong'>[];
  /** OV-12c (P5): Case MT — nguyên nhân theo từng lượt (nhận xét + nhóm của bài lượt đó). */
  nguyenNhanTheoLuot?: { attemptId: number; luot: string; nhanXet: string | null; nhanXetPhuTrach?: string | null; nhom: { code: string; label: string }[] }[];
  /** SV-NX-CASE (N8 ③): nhận xét Speaking chấm chéo chờ GV phụ trách xác nhận Case (null = không chờ). */
  choXacNhanS?: { nhanXet: string | null; nguoiCham: string | null; luot: string; han: string | null; coTheXacNhan: boolean } | null;
  /** N140 PR-A2/A4: Case giữ ở GV cũ tới hết kỳ cuối · chờ người nhận chọn (null = không). */
  banGiao?: BanGiaoCase | null;
  /** 43b: người phụ trách nay nhận Case từ ai · kỳ Kết quả PA dở lúc đổi người (`no` = quá hạn lúc đó) · lớp đang học chưa có GV môn, GVCN giữ thay. */
  nhanTu?: { ten: string; ngay: string; vi: ViDoi } | null; kyChuyen?: { paId: number; han: string; ngay: string; ten: string; no: boolean; vi: ViDoi }[]; choGvMon?: boolean;
  viewer: { canEdit: boolean; canClose: boolean; canApprove: boolean; /** Xác nhận Case Progress (PR-64 a8: chỉ người sửa được Case, GVCN không). */ coTheXacNhanCase?: boolean;
    /** PR-LUI-a2: Mở lại (Case đã hoàn thành, QL/QT) · Sửa Case · Xoá Case / câu chặn · Kỹ năng khoá · tên để sửa. */
    coTheMoLai?: boolean; coTheSua?: boolean; xoa?: 'ngay' | 'xin' | null; choXoa?: boolean; khoaKyNang?: boolean; tenSua?: string | null;
    /** OV-13a (C): ⋯ "Kết thúc PA" cho PA theo quy chế đang chạy — GVCN lớp đang học · Quản lý. */
    coTheKetThucPa?: boolean;
    /** CASE-PA-UI (XM1): thẻ xin xoá Case đang chờ — người gửi Rút lại, QL duyệt tại chỗ. */
    theXoa?: TheYeuCauDto | null; tuChoiXoa?: { lyDo: string | null; luc: string | null } | null };
};

/** Nội dung của ngăn Case: một `KhungPanel` đổi nội dung theo view, không chồng panel. */
export type ViewCase = { loai: 'case' } | { loai: 'ghi-ket-qua'; paId: number } | { loai: 'them-pa' } | { loai: 'hoan-thanh' }
  /* PR-SOS (Q28-3): Xác nhận Case → Xác nhận PA theo quy chế. */
  | { loai: 'xac-nhan' } | { loai: 'xac-nhan-pa'; paId: number }
  /* MO-TA-CASE (N8): Case MT chưa có mô tả → Mô tả Case (mô tả + nhóm ghi thẳng vào Case). */
  | { loai: 'ghi-nhan-xet' }
  /* SV-NX-CASE (N8 ③): Speaking chấm chéo — GV phụ trách chọn mô tả Case. */
  | { loai: 'xac-nhan-s' }
  /* PR-LUI-a2: Sửa Case (+ Xoá Case ở chân). */
  | { loai: 'sua' }
  /* PR-PA (§8): Sửa PA — cùng form Thêm PA; mở từ ⋯ của dòng PA. */
  | { loai: 'sua-pa'; paId: number }
  /* OV-7b: sửa lần ghi Kết quả gần nhất của PA — cùng form Kết quả, điền sẵn. */
  | { loai: 'sua-ket-qua'; followupId: number };

/** "Case Listening" — tên ngắn của Case cho tiêu đề ngăn và dòng "← Case Listening". */
/** Bằng chứng của Case — `ThanCase` đọc; Ngăn Case gọi sớm cùng `/cases/:id` (TD-NGUOI). */
export const duongBangChungCase = (caseId: number) => `/attachments?ownerType=sos_case&ownerId=${caseId}`;

export function tenNganCase(d: { categoryLabel: string | null; category: string | null; chuongTrinh?: string | null }): string {
  /* MH2: máy chủ đã gửi `categoryLabel` theo chương trình ("Case G+V" đọc là "Case Grammar + Vocabulary"). */
  const kn = d.categoryLabel ?? (d.category ? tenMon(d.chuongTrinh ?? null, d.category) : null);
  return kn ? `Case ${kn}` : 'Case';
}
/**
 * Tên Case trên màn: đầu panel, câu hỏi xoá, dải đã xoá đọc cùng một tên. AUDIT-1611 A1-04: Case lớp thường tự sinh ("[Progress Test] L không đạt [SOS 1]")
 * cùng khuôn "Case Listening · Progress Test" (SOS đã ở chip); tên GV tự đặt giữ nguyên.
 */
export function tenCaseHien(data: CaseDetail): string {
  const bai = data.title ? /^\[([^\]]+)\]/.exec(data.title)?.[1] : null;
  return data.tenSos ? [tenNganCase(data), data.tenSos.mt ? `MT${data.tenSos.mt}` : null].filter(Boolean).join(' · ')
    : bai ? `${tenNganCase(data)} · ${dich(bai)}` : (data.title ?? tenNganCase(data));
}

const daBatDau = (iv: any) => iv.status === 'planned' || iv.status === 'started';

/**
 * S5: phần của Case mà `/my-work` đọc (việc Mô tả / Xác nhận Case · Chưa có người · Thêm PA · tiêu đề việc = `caseHeadline` từ `summary` ·
 * trạng thái V4 · người làm). Hai bản trùng → lần lưu không đổi việc nào, khỏi tải lại `/my-work`. Nghi thì thêm trường vào đây (tải lại thừa, không bao giờ thiếu).
 */
export const dauViecCase = (d: CaseDetail) => JSON.stringify([d.summary, d.ownerUserId ?? null, d.status, d.trangThaiV4 ?? null,
  d.choXacNhanS ?? null, d.sos?.hasCause ?? null, (d.interventions ?? []).length, (d.issues ?? []).some((i) => i.role === 'primary')]);

/** Số ngày từ `tu` đến `den` (ISO), `null` khi thiếu. */
function soNgayGiua(tu: string | null | undefined, den: string | null | undefined): number | null {
  if (!tu || !den) return null;
  const a = Date.parse(`${tu.slice(0, 10)}T00:00:00Z`);
  const b = Date.parse(`${den.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(a) || Number.isNaN(b) ? null : Math.round((b - a) / 86_400_000);
}

/** M6 6b-2 (Q1): PA vừa thêm / vừa ghi kết quả — thẻ PA viền nhấn + "✓ {chu} · Hoàn tác" (đường đảo của form, 10 giây). */
export type VuaDoiPa = { paId: number; chu: string; hoanTac?: () => Promise<void>; chonPa?: DaLuuPanel['chonPa']; /** Vừa xác nhận chạy tiếp → dải ✓ nằm ngay chỗ form đó. */ oKhungSos?: boolean; /** N521: vừa lưu kết quả → dải ✓ ở bước Kết quả. */ oKq?: boolean };
/** N521: form thuộc bước Kết quả (ghi, sửa, Mini Test của Bổ trợ), không mở thẻ PA. */
const laFormKq = (f: FormThe | null | undefined): boolean => f === 'ghi' || f === 'ket-thuc-mt' || (!!f && typeof f === 'object');

/** Đích khi mở panel Case (v16 i1 · i2): một panel cho mọi lối vào, cuộn tới đúng phần, thẻ đích viền nhấn — form việc mở sẵn. */
export type DichCase =
  | { loai: 'mo-ta' } | { loai: 'xac-nhan' } | { loai: 'them-pa' } | { loai: 'hoan-thanh' }
  | { loai: 'pa'; paId: number } | { loai: 'ghi-ket-qua'; paId: number; sua?: boolean; /** N259 ②: nơi mở biết PA vừa ghi trong lần mở (khung lô). */ daGhi?: boolean } | { loai: 'xac-nhan-pa'; paId: number };

/** Form đang mở trong một thẻ PA (thay view riêng cũ — [XM3]). */
type FormThe = 'xac-nhan' | 'ghi' | 'ket-thuc' | 'ket-thuc-mt' | { suaKq: number };
const tenForm = (f: FormThe, chonPa = false) => (f === 'xac-nhan' ? (chonPa ? t('Chọn PA') : t('Xác nhận PA')) : f === 'ghi' ? t('Kết quả PA') : f === 'ket-thuc' || f === 'ket-thuc-mt' ? t('Kết thúc PA') : t('Sửa kết quả'));

/** CV-3 (mockup v30 d4): dải điểm của Case — lượt mở / lặp gần nhất có điểm (`milestones`, như `ketQuaGanNhat`) + lượt có điểm trước đó. */
export function diemCase(data: CaseDetail): { diem: number; kv: number | null; thieu: number | null; truoc: number | null } | null {
  const ds = (data.milestones ?? []).filter((x: any) => (x.kind === 'opened' || x.kind === 'repeat') && x.band != null);
  const m = ds[ds.length - 1];
  if (!m) return null;
  const diem = Number(m.band), kv = m.expectation != null ? Number(m.expectation) : null;
  const truoc = ds.length > 1 ? Number(ds[ds.length - 2].band) : null;
  return { diem, kv, thieu: kv != null ? Math.round((diem - kv) * 10) / 10 : null, truoc };
}

/** Báo nơi mở (chân panel): form nào đang mở (chưa lưu) và lần lưu vừa xong (Hoàn tác theo sang việc kế). */
export type BaoThanCase = { formMo: (ten: string | null) => void; /** `null` = vừa Hoàn tác (N272 a6). */ daLuu: (x: DaLuuPanel | null) => void };

/**
 * THÂN CASE MỘT TUYẾN (CASE-PA-UI, mockup v16 a–k, chủ SP 06/11): Case (Phụ trách · Điểm · Nguyên nhân · Mô tả — bấm thẳng giá trị để sửa) → Phương án (thẻ PA bấm
 * mở tại chỗ: xem đủ, sửa, xác nhận, ghi / sửa / xoá kết quả, nhật ký) → Kết luận (Chốt Case + lý do chặn cạnh nút, form ngay trong mục) → Lịch sử · Bằng chứng
 * → Xoá Case. Không view riêng, không ⋯, không panel lồng panel. Dùng chung: panel Case (mọi lối vào) và khối Case trong cột hồ sơ HV (N33 ①).
 */
export function ThanCase({ data, setData, reload, onChanged, onDoiChu, dich: dichMo = null, bao, onDaXoaCase, kyNangTiep = null, dauKhoi = null, hanhDong = null, tuyen = null }: {
  /** Đợt 42a (khung v75 màn 5): khối Tuyến của Case từ Test, ngay sau Kết luận. */ tuyen?: ReactNode;
  data: CaseDetail; setData: (d: CaseDetail) => void; reload: () => void; /** PR-45: form của một PA vừa lưu → `paId` (khung lô biết PA nào xong). */ onChanged?: (paId?: number) => void;
  /** S5: lưu tại chỗ chỉ đổi chữ Case / trường PA (`nhan`) — nơi gọi làm mới hẹp (hồ sơ lớp: cột Case); không truyền = `onChanged`. */
  onDoiChu?: () => void;
  dich?: DichCase | null; bao?: BaoThanCase;
  /** Xoá Case xong (vào Thùng rác) — nơi gọi vẽ dải Hoàn tác thay thân Case. */
  onDaXoaCase: (x: { thungRacId: number | null; ten: string; soPa: number }) => void;
  kyNangTiep?: { ten: string; di: () => void; /** GD-20c: chữ nút gộp riêng ("Lưu · về lưới"), mặc định "Lưu · kỹ năng tiếp ›". */ chu?: string } | null;
  /** CV-3 (mockup v30 d4–d6): panel Case — khối đầu Phụ trách · Hạn (như khối giao việc N113) thay dòng Phụ trách trong chặng Case. */
  dauKhoi?: { han: ReactNode; /** CV-3b: khung lô đã có khối đầu chung — chỉ bỏ dòng Phụ trách trong chặng. */ an?: boolean; /** E2 (mockup v33 e2): dòng "SOS · Phối hợp" ngay dưới khối đầu. */ sau?: ReactNode } | null;
  /** N126 ㉔ (N97): nơi gọi có ⋯ đầu panel → "Không cần theo dõi…" / "Xoá Case" bấm ở đó (`hd`), thân chỉ mở form / hỏi xác nhận; không truyền = nút trong thân như cũ. */
  hanhDong?: { hd: 'ktd' | 'xoa' | null; xong: () => void; /** báo nơi gọi mục ⋯ "Không cần theo dõi…" có được không (cùng điều kiện nút cũ). */ baoKtd?: (co: boolean) => void } | null;
}) {
  const { homNay, ngan } = useNgayNghiepVu();
  const toast = useToast();
  const toi = useSession().session?.user?.id ?? null;
  const tdDau = useContext(TheoDoiDauViec);   // PR Theo dõi việc: ô Theo dõi + Nhật ký của việc Case mở từ Công việc (vào khối đầu sẵn có)
  const vw = data.viewer;
  const canDong = data.status !== 'done';
  const primary = data.issues.find((i) => i.role === 'primary') ?? null;
  const context = data.issues.filter((i) => i.role === 'context');
  const laMt = !!data.sos?.laMt;
  /* Đang chạy lên trên, đã khép xuống dưới; mới nhất trước. PA mới của đề xuất đổi PA đang chờ / bị từ chối nằm ở thẻ PA gốc. */
  /* L54 (chủ SP 07/12, ảnh 5): form Xác nhận Case đã có PA Bổ trợ (xem + Sửa) — mục ② không lặp lại thẻ đó; Case chưa xác nhận thì PA không hiện như đã chốt. */
  const boTroTrongXn = (x: any) => x.kind === 'bo_tro' && x.chuaChay && !!data.sos?.awaitingCause && !!vw.coTheXacNhanCase && canDong;
  /* N521: PA quy chế đã gộp vào PA cùng loại đang chạy lúc xác nhận chạy tiếp, chưa từng chạy riêng: không đứng thành một PA "Xong" nữa (lịch sử Case vẫn ghi). */
  const daGop = (x: any) => x.preset && !x.confirmedAt && x.closedReason === 'doi_pa' && (data.interventions ?? []).some((y: any) => y.id === x.supersededBy && y.kind === x.kind);
  const dsPa = [...(data.interventions ?? [])].filter((x) => !(x.laPaDoi && (x.approvalState === 'pending' || x.approvalState === 'declined')) && !boTroTrongXn(x) && !daGop(x)).sort((a, b) =>
    Number(daBatDau(b)) - Number(daBatDau(a)) || (b.id as number) - (a.id as number));
  const lichSu = buildLichSu(data);
  const chuPb = chuPhanBietPa(dsPa.filter((x) => !(x.awaitingConfirmation && chiXacNhanPa(x))).map((x) => ({ id: x.id, ten: tenDauPa(x.kind, x.description), moTa: dichDu(moTaPa(x)), tu: x.startedDate ? t('từ {ngay}', { ngay: ngan(x.startedDate) }) : null })));
  const bc = useApi<{ rows: unknown[] }>(duongBangChungCase(data.id), [data.id]);
  const box = useRef<HTMLDivElement>(null);

  /* Thẻ mở · form trong thẻ · thẻ vừa đổi (viền nhấn + "✓ … · Hoàn tác" 10 giây) · dải đã xoá PA. Đích mở sẵn theo lối vào. */
  /* N259 ② (chủ SP 16/12): mở theo việc Kết quả PA mà PA đã ghi kỳ này (chưa tới kỳ sau / PA đã xong / nơi mở báo vừa ghi) → không bày form rỗng
     để gõ rồi bị chặn: thẻ gập + khối gọn ✓ (ThePa `daGhi`), bấm thẻ vẫn xem đủ, "Sửa" mở form Sửa kết quả. PTA 17/12 (K8): mở từ Đã hoàn thành
     (`sua`) cũng khối gọn — không bày form Sửa điền sẵn (thay XM-2 09/12); chưa có lần ghi → form ghi như cũ. */
  const dichGhiXong = (() => {
    if (dichMo?.loai !== 'ghi-ket-qua') return false;
    const iv = (data.interventions ?? []).find((x: any) => x.id === dichMo.paId);
    if (!iv || !(data.followups ?? []).some((f: any) => f.interventionId === iv.id && f.outcome)) return false;
    return !!dichMo.daGhi || !!dichMo.sua || !(iv.status === 'started' || iv.status === 'planned') || (!!iv.actionDue && !iv.gvCuCuoi && !toiKyGhi(iv.actionDue, homNay, iv.ky));
  })();
  const dauForm = (): [number, FormThe] | null => {
    if (!dichMo || !vw.canEdit || dichGhiXong) return null;   // KC-2 (N88): người chỉ xem (CX · Head CN khác…) mở Case từ Công việc → thẻ đọc, không mở sẵn form ghi
    if (dichMo.loai === 'ghi-ket-qua') {   // đã có lần ghi → khối gọn (`dichGhiXong`), không tới đây
      const st = data.interventions?.find((x) => x.id === dichMo.paId)?.status;
      return st === 'completed' || st === 'cancelled' ? null : [dichMo.paId, 'ghi'];   // PA đã khép mà chưa ghi (chốt Case thẳng): không còn gì để ghi, form sẽ bị coi là đang sửa
    }
    if (dichMo.loai === 'xac-nhan-pa') return [dichMo.paId, 'xac-nhan'];
    return null;
  };
  /* Đợt 42a (khung v75 `noi`): vào Case có PA chờ cùng loại PA đang chạy → phần xác nhận mở sẵn trong thẻ PA, mục Case gập; nhớ lúc mở để xác nhận xong bố cục không nhảy. */
  const [paCungLoai] = useState<number | null>(() => (data.viewer.canEdit && data.status !== 'done' ? (data.interventions ?? []).find(chiXacNhanPa)?.id ?? null : null));
  const [mo, setMo] = useState<Record<number, boolean>>(() => {
    const id = dichMo && 'paId' in dichMo ? dichMo.paId : dichMo ? null : paCungLoai;
    return id && !dichGhiXong && dichMo?.loai !== 'ghi-ket-qua' ? { [id]: true } : {};
  });
  const [form, setForm] = useState<Record<number, FormThe | undefined>>(() => { const f = dauForm(); return f ? { [f[0]]: f[1] } : {}; });
  /* Chốt Case khép luôn các PA: phần đang ghi dở ở form Kết quả lưu nháp trước, rồi form đóng. Hoàn tác thì mở lại từ nháp. Lưu nháp hỏng thì để form lại, không mất chữ. */
  const [nhapDo] = useState<NhapDo>(() => new Map());
  const nhapDaGiu = useRef(true);
  const giuNhapDo = async () => { nhapDaGiu.current = (await Promise.all([...nhapDo.values()].map((luu) => luu()))).every(Boolean); };
  const dongForm = () => { if (nhapDaGiu.current) setForm((f) => Object.fromEntries(Object.entries(f).filter(([, x]) => x && typeof x === 'object'))); };
  const [vuaDoi, setVuaDoi] = useState<VuaDoiPa | null>(null);
  const [moPa, setMoPa] = useState(() => !!dichMo && 'paId' in dichMo && dichMo.loai !== 'ghi-ket-qua' || (data.status !== 'done' && conPaTuChoi(dsPa)));   // bước Phương án đã ✓: bung thẻ PA (vào thẳng một PA, có PA vừa bị Head từ chối thì bung sẵn)
  const [daXoaPa, setDaXoaPa] = useState<{ paId: number; ten: string; thungRacId: number | null; viTri: number } | null>(null);
  /* KC-2 (rà bảo mật #2551, luật ⑯): mở sẵn form theo đích chỉ khi sửa được Case — người chỉ xem (CX, Head không SOS_EDIT) không thấy form rồi 403. */
  const [themPa, setThemPa] = useState(dichMo?.loai === 'them-pa' && !!vw.canEdit);
  const [hoanThanh, setHoanThanh] = useState(dichMo?.loai === 'hoan-thanh' && !!vw.canEdit);
  const chotVuaGhi = useRef<ChotVuaGhi | null>(null);
  const [vuaHt, setVuaHt] = useState<DaLuuPanel | null>(null);   // PR-64 (K5): vừa Chốt Case → "✓ … · Hoàn tác" ở Kết luận
  const [ktdTrong, setKtdTrong] = useState(false);
  const ktd = hanhDong ? hanhDong.hd === 'ktd' : ktdTrong;
  const setKtd = (v: boolean) => { if (!hanhDong) setKtdTrong(v); else if (!v) hanhDong.xong(); };
  /* Chọn từ ⋯ đầu panel → đưa form / hộp hỏi (cuối thân) vào tầm nhìn; Chốt Case đang mở thì đóng (form Không cần theo dõi nằm cùng chỗ). */
  useEffect(() => {
    if (!hanhDong?.hd) return;
    if (hanhDong.hd === 'ktd') setHoanThanh(false);
    const h = setTimeout(() => box.current?.querySelector<HTMLElement>(hanhDong.hd === 'ktd' ? '[data-ket-luan]' : '.cuoi-case')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
    return () => clearTimeout(h);
  }, [hanhDong?.hd]);   // eslint-disable-line react-hooks/exhaustive-deps   // RKC-2c ④: "Không cần theo dõi…" khi Case SOS đã có PA chạy (máy chủ hỏi nêu PA sẽ dừng)
  const dichPa = dichMo && 'paId' in dichMo ? dichMo.paId : null;
  /* Thẻ PA tự mở form Xác nhận khi `mo` + PA chờ xác nhận (ThePa `formHien`) — cùng điều kiện, đọc dữ liệu đã nạp. */
  const formXacNhanMo = Object.values(form).includes('xac-nhan') || (!!data.viewer.canEdit && !!data.sos?.hasCause && data.status !== 'done'
    && (data.interventions ?? []).some((iv: any) => iv.awaitingConfirmation && mo[iv.id] && !form[iv.id]));
  const tenFormMo = themPa && data.sos?.hasCause ? t('PA mới') : hoanThanh ? t('Chốt Case')
    : (() => { const k = Object.entries(form).find(([, f]) => f); return k ? tenForm(k[1]!, !!(data.interventions ?? []).find((x: any) => x.id === Number(k[0]))?.chonPa?.canHead) : null; })();
  useEffect(() => { bao?.formMo(tenFormMo); }, [tenFormMo]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Đợt 42a (khung v75 `noi`): PA chờ cùng loại PA đang chạy xác nhận ngay trong thẻ PA đang chạy (N521); lưu xong dải "✓ … · Hoàn tác" ở lại đó. */
  const [giuSos, setGiuSos] = useState<number | null>(null);   // vừa Hoàn tác, Case chưa tải lại xong: khung ở nguyên để giữ ô GV vừa bấm
  const paSos = (data.interventions ?? []).find((x: any) => (vuaDoi?.oKhungSos ? x.id === vuaDoi.paId : !!mo[x.id] && (x.id === giuSos
    || (canDong && !!vw.canEdit && !!data.sos?.hasCause && x.awaitingConfirmation && chiXacNhanPa(x))))) ?? null;
  const daVe = useRef(false);
  useEffect(() => { if (daVe.current && paSos) box.current?.querySelector<HTMLElement>('.khung-sos')?.scrollIntoView({ block: 'nearest' }); daVe.current = true; }, [paSos?.id]);   // eslint-disable-line react-hooks/exhaustive-deps   // mở từ nút ở danh sách PA (bên dưới)
  /* Cuộn tới phần đích một lần khi mở (Mô tả · thẻ PA · form). */
  useEffect(() => {
    const sel = dichPa ? `[data-pa-id="${dichPa}"]` : dichMo?.loai === 'them-pa' ? '[data-pa-moi]' : dichMo?.loai === 'hoan-thanh' ? '[data-ket-luan]' : null;
    if (sel && !dauKhoi?.an && !(data.interventions ?? []).some((x: any) => x.id === dichPa && x.chonPa)) box.current?.querySelector<HTMLElement>(sel)?.scrollIntoView({ block: 'nearest' });   // CV-3b: trong khung lô không cuộn (danh sách HV + khối đầu giữ trong tầm mắt)
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  /* Bấm Chốt Case: form dài hơn nút vừa bấm, mở ra bị chân panel cắt ngang ô chữ → đưa cả form vào tầm nhìn. */
  useEffect(() => { if (hoanThanh && !dauKhoi?.an) box.current?.querySelector<HTMLElement>('[data-ket-luan]')?.scrollIntoView({ block: 'nearest' }); }, [hoanThanh]);   // eslint-disable-line react-hooks/exhaustive-deps

  const lamMoi = () => { reload(); onChanged?.(); };
  const baoHtPa = useContext(BaoHoanTacPa), baoHtCase = useContext(BaoHoanTacCase);
  /* Đợt 60b: Mở lại Case, Hoàn tác Chốt Case = việc về CHƯA xong → không đi `onChanged` ("đã làm": dòng ở Công việc giữ ✓). */
  const veMo = () => { reload(); if (bao) bao.daLuu(null); else onChanged?.(); baoHtCase?.(data.id); };
  /* S5 (chỗ 5): lưu nháp KQ PA (`baoNhapPa`, máy chủ trả bản nháp) → đặt vào PA của Case đang mở, không tải lại `/cases`. */
  const dataRef = useRef(data); dataRef.current = data;
  useEffect(() => ngheNhapPa((paId, nhap) => {
    const d = dataRef.current;
    if (!(d.interventions ?? []).some((iv) => iv.id === paId)) return;
    setData({ ...d, interventions: d.interventions.map((iv) => (iv.id === paId ? { ...iv, nhapKetQua: nhap } : iv)) });
    quenBanXem(`/cases/${d.id}$`, false);   // tải lại Case đang bay (vd sau Lưu kết quả PA khác) vẫn về — máy chủ đã có nháp
  }), [setData]);
  /* Lưu tại chỗ (Case / một PA): máy chủ trả đúng Case vừa đổi → thay dữ liệu, không tải lại cả Case; danh sách việc làm mới. */
  /* S5 LAM-MOI-HEP: `/my-work` chỉ khi lần lưu có thể đổi việc (`dauViecCase` khác, hoặc trường PA — hạn / người). Hồ sơ + thẻ kỹ năng ĐÚNG em luôn
     (thẻ kỹ năng chứa cả chữ Case: mô tả, nguyên nhân); bỏ bài trên lớp, Ý thức, em khác. */
  const nhan = (d: CaseDetail, pa = false) => {
    const doiViec = pa || dauViecCase(data) !== dauViecCase(d);
    setData(d);
    quenBanXem(`/cases/${d.id}$`);   // mở lại panel trong 10 s không hiện bản trước lần lưu
    if (doiViec) { invalidate('/my-work'); invalidate('/tuyen/phoi_hop'); }   // Đợt 61: Tuyến đang mở ghi trạng thái, hạn của Case
    lamMoiHoSoEm(d.student?.id);
    (pa ? onChanged : onDoiChu ?? onChanged)?.();   // trường PA (hạn, người) có thể đổi số đếm của lớp → làm mới rộng như cũ
  };
  const xongForm = (paId: number) => (x?: DaLuuPanel) => {
    setGiuSos(null);
    setForm((f) => ({ ...f, [paId]: undefined })); setMo((m) => ({ ...m, [paId]: false }));
    setVuaDoi({ paId: x?.paId ?? paId, chu: x?.chu ?? t('Đã lưu'), hoanTac: x?.hoanTac, chonPa: x?.chonPa, oKhungSos: paSos?.id === paId, oKq: laFormKq(form[paId]) });
    if (!laFormKq(form[paId])) setMoPa(true);   // dải "✓ … · Hoàn tác" nằm ở thẻ PA
    if (x) bao?.daLuu(x);
    reload(); onChanged?.(x?.paId ?? paId);
  };

  /* ─── Case: Phụ trách · Điểm · Nguyên nhân · Mô tả */
  const suaCase = !!vw.coTheSua;   // RKC-2a: Case đã hoàn thành sửa thẳng (có lịch sử)
  const [nhomNhap, setNhomNhap] = useState<string[]>([]);   // Case chưa mô tả: nhóm lưu CÙNG mô tả (một lần ghi — máy chủ đòi đủ hai; N364: Case chuyển lên FT cũng vậy)
  const choNhanXet = data.trangThaiV4?.k === 'cho-nhan-xet';
  const choXacNhan = !!data.sos?.awaitingCause && !!vw.coTheXacNhanCase && canDong;
  const s = data.choXacNhanS?.coTheXacNhan && canDong ? data.choXacNhanS : null;
  const viecMoTa = (choNhanXet && !!vw.canEdit) || !!s;
  const nguoiViec = data.ownerUserId && data.ownerUserId !== toi ? data.owner : null;
  const hanViec = data.viecTiep?.han ? ngan(data.viecTiep.han) : null;
  /* N126 ㉑: "việc của … · hạn …" không hiện chữ (hạn đã ở khối đầu) — giữ cho trình đọc màn hình + viền nhấn ô trống (`viec-toi`). */
  const nhanViec = viecMoTa ? <span className="sr-only">{nguoiViec ? t('việc của {ten}', { ten: nguoiViec }) : t('việc của bạn')}{hanViec ? ` · ${t('hạn {ngay}', { ngay: hanViec })}` : ''}</span> : null;

  /* CV-3 (mockup v30 d4 · d5, N106): chặng ① Case — dải Điểm · Kỳ vọng · Thiếu · MT trước, ô Nguyên nhân, Mô tả (nhãn trên, ô dưới); Phụ trách lên khối đầu panel (`dauKhoi`). */
  const diem = diemCase(data);
  const moTaXong = !!primary && !!(laMt ? primary.observation : data.summary || primary.observation);
  const ttCase = canDong && (choXacNhan || viecMoTa || !moTaXong) ? 'dang' : 'xong';
  /* N126 ㉔ (L12, PTA chốt: Mô tả chỉ chặn XÁC NHẬN PA): việc đang làm là Kết quả PA / Mini Test mà Case chưa mô tả → ① gập một dòng (bấm mở), không bày form chồng việc. */
  const viecPa = dichMo?.loai === 'ghi-ket-qua';
  /* Góp ý GV 03/12 C (v33 c1 · c1b · c2): việc Xác nhận PA / Kết quả PA, Case đã mô tả → ① gập MỘT dòng (kỹ năng · thiếu · nguyên nhân · Xem Case ▾), bấm bung / gập tại chỗ. */
  const viecXn = ttCase === 'xong' && dichMo?.loai !== 'mo-ta';   // N521: bước xong nào cũng một dòng, bấm để xem
  const [moCase, setMoCase] = useState(() => !(viecPa && (choXacNhan || viecMoTa || !moTaXong)) && !viecXn);
  const phuCase = ttCase === 'xong' && primary ? [primary.byName, primary.createdAt ? ngan(primary.createdAt) : null].filter(Boolean).join(' · ') : t('chờ mô tả');
  const caseGap = !moCase && ttCase === 'dang' ? (
    <div className="muc cs-buoc" data-tt="dang" data-case-gap>
      <p className="muc-h">Case<span className="muc-phu">{choXacNhan ? t('chờ xác nhận') : phuCase}</span>
        <span className="phai-h"><button type="button" className="link-nho inline-flex min-h-[44px] items-center gap-1.5 sm:min-h-0" aria-expanded={false} onClick={() => setMoCase(true)}>{t('Mở')} <MuiChev noi nho mo={false} /></button></span></p>
    </div>
  ) : null;
  const tomCase = [
    [data.categoryLabel ? dich(data.categoryLabel) : null, diem?.thieu != null && diem.thieu < 0 ? `−${fmtBand(-diem.thieu)}` : null].filter(Boolean).join(' '),
    primary?.label ? dich(primary.label) : null,
  ].filter(Boolean).join(' · ');
  const nutGap = viecXn ? (
    <span className="phai-h"><button type="button" className="link-nho inline-flex min-h-[44px] items-center gap-1.5 sm:min-h-0" aria-expanded={moCase} onClick={() => setMoCase(!moCase)}>
      {moCase ? t('Thu gọn') : t('Xem Case')} <MuiChev noi nho mo={moCase} /></button></span>
  ) : null;
  /* N331 (mockup v53): MT mới còn SOS mà còn PA đang chạy → SOS cũ → mới, điểm, quy chế ngay ở Case (cả khi gập). */
  const paChon = canDong ? (data.interventions ?? []).find((x: any) => x.chonPa) : null;
  const dongSos = paChon && !chiXacNhanPa(paChon) ? dongSosMoi(paChon.chonPa, paChon.kind, ngan) : [];   // PA cùng loại: điểm, quy chế đã ở phần xác nhận của bước Phương án
  const caseGon = viecXn && !moCase ? (
    <div className="muc cs-buoc" data-tt="xong" data-case-gap>
      <p className="muc-h">Case<span className="muc-phu">{tomCase}</span>{nutGap}</p>
      <TruongDoc dong={dongSos} />
    </div>
  ) : null;
  /* Chủ SP 08/12 (PTA, mockup v30 'xac-nhan'): Case chờ xác nhận có PA Bổ trợ → PA ở bước ② (form Xác nhận Case vẽ vào đây), không mẩu rời trong ①. */
  const boTroXn = choXacNhan ? (data.interventions ?? []).find((x: any) => x.kind === 'bo_tro' && x.status === 'planned') ?? null : null;
  const [oPa, setOPa] = useState<HTMLElement | null>(null);
  const [oPaDau, setOPaDau] = useState<HTMLElement | null>(null);
  const caseMuc = caseGap ?? caseGon ?? (choXacNhan ? (
    /* Progress Test: Xác nhận Case MỘT bước (nhóm + mô tả + PA Bổ trợ) — form cũ đủ trường, đặt ngay trong mục Case. */
    <div className="muc cs-buoc" data-tt="dang"><p className="muc-h">Case<span className="muc-phu">{t('chờ xác nhận')}</span></p>
      <KhungTrongThe.Provider value>
        <BuocPaXacNhan.Provider value={boTroXn ? { than: oPa, dau: oPaDau } : null}><XacNhanCasePanel data={data} onClose={() => {}} onXong={lamMoi} /></BuocPaXacNhan.Provider>
      </KhungTrongThe.Provider>
    </div>
  ) : (
    <div className="muc cs-buoc" data-tt={ttCase}>
      <p className="muc-h">Case{phuCase && <span className="muc-phu">{phuCase}</span>}
        {choNhanXet && !!vw.canEdit && !s && <span className="ml-1.5"><DongQuyChe kieu="i" qc={quyCheMoTaCase(hanViec)} /></span>}{nutGap}</p>
      {data.yeuCauCase && vw.canApprove && <div className="pb-2"><TheYeuCau gon yc={data.yeuCauCase} onXong={lamMoi} /></div>}
      {!dauKhoi && (
        <dl className="fld">
          <dt>{t('Phụ trách')}</dt>
          <dd><PhuTrach data={data} toi={toi} onDoi={nhan} reload={reload} /></dd>
        </dl>
      )}
      {diem && (
        <div className="cs-diem">
          <span>{t('Điểm')} <b className={diem.thieu != null && diem.thieu < 0 ? 'xau' : 'tot'}>{fmtBand(diem.diem)}</b></span>
          {diem.kv != null && <span>{t('Kỳ vọng')} <b>{fmtBand(diem.kv)}</b></span>}
          {diem.thieu != null && diem.thieu < 0 && <span>{t('Thiếu')} <b className="xau">{`−${fmtBand(-diem.thieu)}`}</b></span>}
          {diem.truoc != null && <span>{t('MT trước')} <b>{fmtBand(diem.truoc)}</b></span>}
          {data.luot && <span className="cs-diem-luot"><LinkLuot luot={data.luot} kn={data.topic} /></span>}
        </div>
      )}
      <TruongDoc dong={dongSos.filter((_, i) => i !== 1 || !diem)} />
      {/* CV-3 (d4 · d4a): Case chưa có nguyên nhân, người sửa được → "Nhóm nguyên nhân *" + hàng chip trần (không nút "Chưa có", không hộp lồng); đã có → ô một hàng. */}
      {!primary && suaCase && !s ? <>
        <p className="cs-nhan">{t('Nhóm nguyên nhân')}<span aria-hidden className="text-bad"> *</span></p>
        <NguyenNhan data={data} sua tran nhap={{ v: nhomNhap, dat: setNhomNhap }} onDoi={nhan} reload={reload} />
      </> : (
        <div className="cs-hop">
          <span className="cs-hop-nhan">{t('Nguyên nhân')}</span>
          <span className="cs-hop-gt"><NguyenNhan data={data} sua={suaCase && !s} nhap={!primary ? { v: nhomNhap, dat: setNhomNhap } : null} onDoi={nhan} reload={reload} /></span>
        </div>
      )}
      <p className="cs-nhan">{t('Mô tả')}{!moTaXong && (suaCase || !!s) && <span aria-hidden className="text-bad"> *</span>}</p>
      <div className="cs-mo-ta">
        <MoTaCase data={data} sua={suaCase || !!s} viec={nhanViec} tuMo={dichMo?.loai === 'mo-ta' || (dichMo === null && viecMoTa)} nhomNhap={nhomNhap} onDoi={nhan} reload={reload} onXong={lamMoi}
          tep={(bc.data?.rows ?? []) as TepO[]} onDoiTep={bc.reload} />
        {/* GD-4b Q13: việc Mô tả Case (Case MT chưa có mô tả) — dòng quy chế ngay dưới ô (ô tự lưu, không hàng nút). */}
        {primary?.observation && primary.moTaTuMt && <span className="nguon basis-full">{t('theo nhận xét {mt}', { mt: primary.moTaTuMt })}</span>}
        {primary?.nhanXetPhuTrach && (
          <span className="basis-full text-[13px] text-slate-300"><span className="text-slate-400">{t('Nhận xét GV phụ trách')}:</span> <ChuDich ngoac chu={primary.nhanXetPhuTrach} nguon={data.attemptId ? { bang: 'assessment_scores', id: data.attemptId, cot: 'nhan_xet_phu_trach', kyNang: 'speaking' } : null} /></span>
        )}
        {data.note && <span className="basis-full text-[13px] text-slate-400"><ChuDich chu={data.note} nguon={{ bang: 'sos_cases', id: data.id, cot: 'note' }} /></span>}
      </div>
      {context.length > 0 && (
        <div className="cs-hop">
          <span className="cs-hop-nhan">{t('Bối cảnh')}</span>
          <span className="cs-hop-gt">{context.map((i) => <Nhan key={i.id} tone="muted" dut title={i.observation ?? undefined}>{i.label}</Nhan>)}</span>
        </div>
      )}
    </div>
  ));

  /* ─── Phương án */
  /* RKC-2a / 2b: Case đã hoàn thành, chờ duyệt "Không cần theo dõi" → vẫn hiện; máy chủ hỏi (Mở lại Case / rút đề nghị). */
  /* SOS-TAM-PA (chủ SP 11/11): Case tạm (SOS chưa chốt) thêm PA được — chưa có hạn ghi kết quả tới khi chốt. */
  /* N364: Case chưa có Mô tả → chưa thêm / chọn PA; nút vẫn hiện nhưng khoá, "Viết Mô tả" đưa con trỏ vào ô Mô tả ngay trong khung. Máy chủ chặn cùng luật. */
  const thieuMoTa = !data.sos?.hasCause;
  const themPaDuoc = !!vw.canEdit && !thieuMoTa;
  /** Đợt 62b (N539 ③): mọi PA đã xong mà Case còn phải có PA → hạn Thêm PA cạnh nút. */
  const hanHetPa = dsPa.length && canDong && data.viecTiep?.loaiHan === 'lap-pa' ? data.viecTiep.han : null;
  const vietMoTa = () => {
    setMoCase(true);
    setTimeout(() => {
      const o = box.current?.querySelector<HTMLElement>('.cs-mo-ta :is(textarea, [contenteditable="true"], .o-trong)') ?? box.current?.querySelector<HTMLElement>('.cs-buoc textarea');
      o?.scrollIntoView({ block: 'center' });
      if (o?.classList.contains('o-trong')) o.click(); else o?.focus();   // ô trống: bấm là mở ô gõ, con trỏ sẵn trong ô
    });
  };
  const coPaBatBuoc = (data.interventions ?? []).some((x: any) => x.batBuoc && (x.status === 'planned' || x.status === 'started'));
  /* N521 (chủ SP 27/12, `thiet-ke/v77`): bước ③ Kết quả — mỗi PA đã chạy một dòng (kết quả gần nhất, hạn, nút ghi); form và các kỳ đã ghi mở ngay đó (ThePa vẽ vào `oKq`). */
  const conCho = dsPa.some((x) => x.awaitingConfirmation || x.approvalState === 'pending') || !!paSos?.awaitingConfirmation;
  const [oKq, setOKq] = useState<HTMLElement | null>(null);
  const dangAn = !!useContext(HienLaiPanel);   // khung nhiều HV: thân của HV khác, đang ẩn
  const dsKq = dsPa.filter((x) => !x.awaitingConfirmation && !x.chuaChay && (((x.status === 'started' || x.status === 'planned') && x.approvalState !== 'pending') || laFormKq(form[x.id]) || (data.followups ?? []).some((f: any) => f.interventionId === x.id && f.outcome)));
  useEffect(() => { if (oKq && viecPa && !dangAn) oKq.scrollIntoView({ block: 'nearest' }); }, [oKq, dangAn]);   // eslint-disable-line react-hooks/exhaustive-deps   // mở theo việc Kết quả PA, cả trong khung nhiều HV: ô phải điền nằm dưới các bước đã ✓
  const the = (iv: any, khung = false, duoi: ReactNode = null) => (
    <ThePa key={khung ? `sos-${iv.id}` : iv.id} khung={khung} duoi={duoi} iv={iv} data={data} homNay={homNay} ngan={ngan} toi={toi}
      mo={!!mo[iv.id]} setMo={(v) => setMo((m) => ({ ...m, [iv.id]: v }))}
      form={form[iv.id] ?? null} setForm={(f) => { setForm((x) => ({ ...x, [iv.id]: f ?? undefined })); if (f && !laFormKq(f)) setMo((m) => ({ ...m, [iv.id]: true })); }}
      oKq={oKq} nhieuPa={dsKq.length > 1} chuPb={chuPb.get(iv.id)} choXn={!!paSos?.awaitingConfirmation && paSos.kind === iv.kind} dichKq={viecPa}
      dich={dichPa === iv.id} daGhi={dichGhiXong && dichPa === iv.id} vua={vuaDoi && vuaDoi.paId === iv.id && !!vuaDoi.oKhungSos === khung ? vuaDoi : null} onHoanTac={() => { setVuaDoi(null); if (khung) { setGiuSos(iv.id); setMo((m) => ({ ...m, [iv.id]: true })); } if (baoHtPa) { reload(); baoHtPa(iv.id); } else if (bao) { reload(); bao.daLuu(null); } else lamMoi(); }}
      onXongForm={xongForm(iv.id)} onDoi={(d) => nhan(d, true)} lamMoi={lamMoi} kyNangTiep={kyNangTiep}
      onDaXoa={(x) => { setDaXoaPa({ ...x, paId: iv.id, viTri: dsPa.indexOf(iv) }); lamMoi(); }} />
  );
  const theXoa = daXoaPa && (
    <DaiDaXoa key={`xoa-${daXoaPa.paId}`} chu={<>{t('Đã xoá PA')} <b>{daXoaPa.ten}</b></>} thungRacId={daXoaPa.thungRacId}
      onKhoiPhuc={() => { setDaXoaPa(null); lamMoi(); toast.push('ok', t('Đã khôi phục')); }} onHet={() => setDaXoaPa(null)} />
  );
  /* Rà #2542 (L12: Mô tả Case chỉ chặn XÁC NHẬN PA): Case chưa mô tả → CHỈ thẻ PA chờ xác nhận mờ + khoá; PA đang chạy giữ nguyên. */
  const khoaXn = canDong && ttCase !== 'xong' && !viecPa;
  const choMoTa = (x: any) => x.awaitingConfirmation;   // L50 (07/12, thay N128): Case chưa mô tả thì PA chờ, cả Case MT
  /* N521: xác nhận chạy tiếp nằm ngay trong thẻ PA đang chạy cùng loại; PA đó ở Case khác cùng kỹ năng thì đứng cuối danh sách. */
  const oSos = paSos && the(paSos, true), theChuaSos = paSos && dsPa.find((x) => x.id !== paSos.id && !x.awaitingConfirmation && x.kind === paSos.kind && (x.status === 'started' || x.status === 'planned'));
  const dsThe = dsPa.filter((x) => x.id !== daXoaPa?.paId && !(x.id === paSos?.id && (x.awaitingConfirmation || theChuaSos))).map((iv) => (khoaXn && choMoTa(iv) ? <div key={iv.id} className="cho-luot">{the(iv)}</div> : the(iv, false, iv === theChuaSos ? oSos : null)));
  if (oSos && !theChuaSos) dsThe.push(oSos);
  if (theXoa) dsThe.splice(Math.min(daXoaPa!.viTri, dsThe.length), 0, theXoa);
  /* N126 ㉑: Case chưa mô tả → ② "chờ" (vòng nét đứt, thân mờ, khoá) trừ khi việc đang làm là Kết quả PA / Mini Test (L12: không bị Mô tả chặn). */
  const paChoMoTa = khoaXn && dsPa.some(choMoTa);
  /* ② vòng nét đứt chỉ khi MỌI PA còn chờ xác nhận (chưa PA nào chạy); có PA chạy / không PA → như cũ. */
  const ttPa = ttBuocPa({ canDong, ds: dsPa, cho: conCho || !!themPa, dangLam: ttCase === 'xong' || !!viecPa });
  /* Bước Phương án đã ✓ thu một dòng (khung v77). Còn điều chờ ở một PA, đang thêm, đang ghi form xác nhận / kết thúc, vừa xoá: bày đủ, không cho thu. */
  const paPhaiThay = themPa || !!daXoaPa || dsPa.some((x) => paCanThay(x) || (form[x.id] && !laFormKq(form[x.id])));
  const coThu = ttPa === 'xong' && !paPhaiThay, paThu = coThu && !moPa;
  const tomPa = paThu ? tomPaCase(dsPa.map((x) => ({ id: x.id, ten: tenDauPa(x.kind, x.description), chay: x.status === 'started' || x.status === 'planned', tuChoi: x.approvalState === 'declined', dung: x.status === 'cancelled' })), chuPb) : '';
  const tomRieng = tomPa.length > 45;   // dài thì đứng riêng dòng dưới tiêu đề
  if (!paThu && !moPa) setMoPa(true);   // đã bung thì giữ tới khi người dùng tự thu: điều đang chờ vừa xong không làm ô đang gõ biến mất
  const soPa = dsPa.length - Number(!!paSos?.awaitingConfirmation);   // PA chờ nằm trong thẻ PA đang chạy, không đếm riêng
  const boFinalChay = dsPa.some((x) => x.kind === 'bo_tro_mien_phi' && (x.status === 'started' || x.status === 'planned'));   // N355 ③: PA này không chờ Xác nhận Case
  const paMuc = boTroXn ? (
    <div className="muc cs-buoc" data-tt={boFinalChay ? 'dang' : 'cho'}>
      <p className="muc-h">{t('Phương án')}{!boFinalChay && <span className="muc-phu">{t('chạy khi xác nhận Case')}</span>}<span className="phai-h" ref={setOPaDau} /></p>
      <div className="ds-pa"><div ref={setOPa} />{dsThe}</div>
    </div>
  ) : (
    <div className="muc cs-buoc" data-tt={ttPa}>
      {/* N534: khung nhiều HV (thân ~340 px) thiếu chỗ thì cụm nút xuống hàng, không đẩy panel cuộn ngang. */}
      <p className={`muc-h ${data.themPaChan && ttPa !== 'xong' ? 'max-sm:flex-wrap' : 'flex-wrap'}`}><span className="whitespace-nowrap">{t('Phương án')}</span>{soPa > 0 && !paThu && <span className="dem">{soPa}</span>}
        {paThu && <span className={`muc-phu ${tomRieng ? 'order-last !ml-0 basis-full' : 'min-w-0'}`} data-pa-thu>{tomPa}</span>}
        {!paThu && !!data.paChay?.n && !data.themPaChan && <span className="muc-phu whitespace-nowrap">{t('{n}/{toiDa} PA đang chạy', data.paChay)}</span>}   {/* N157: đủ thì lý do tại nút đã nói "Đủ 3 PA đang chạy" — không lặp */}
        {paChoMoTa && !vw.canEdit && <span className="muc-phu inline-flex items-center gap-1 whitespace-nowrap"><IconKhoa />{t('chờ Mô tả Case')}</span>}
        {thieuMoTa && !!vw.canEdit && <span className="ml-auto flex shrink-0 gap-2">
          <button type="button" className={`btn btn-sm ${!canDong ? '' : 'btn-primary'}`} onClick={vietMoTa}>{t('Viết Mô tả')}</button>
          <button type="button" className="btn btn-sm" disabled title={t('Viết Mô tả Case trước rồi mới chọn PA.')}>{t('+ Thêm PA')}</button>
        </span>}
        {themPaDuoc && !themPa && !(paThu && data.themPaChan) && <>   {/* thu mà đủ 3 PA: nút tắt + lý do nằm sau "Xem PA" */}
          {/* N157: đủ 3 PA đang chạy → nút tắt, lý do + bước tiếp cạnh nút (375: dòng riêng dưới tiêu đề); máy chủ `themPaChan`, cũng chặn khi lưu. */}
          {data.themPaChan && <span id={`pa-chan-${data.id}`} className={`ly-do ${coThu ? 'order-last basis-full' : 'sm:ml-auto max-sm:order-last max-sm:basis-full'}`}>{dich(data.themPaChan)}</span>}
          {hanHetPa && <span className="muc-phu ml-auto whitespace-nowrap">{t('Hết PA')} · {t('hạn {ngay}', { ngay: ngan(hanHetPa) })}</span>}
          <button type="button" className={`btn btn-sm min-h-[44px] sm:min-h-0 ${data.themPaChan ? (coThu ? 'ml-auto' : 'max-sm:ml-auto') : hanHetPa ? '' : 'ml-auto'} ${dsPa.length && !hanHetPa ? '' : 'btn-primary'}`} disabled={!!data.themPaChan}
            aria-describedby={data.themPaChan ? `pa-chan-${data.id}` : undefined} onClick={() => setThemPa(true)}>{t('+ Thêm PA')}</button>
        </>}
        {coThu && <button type="button" className={`link-nho inline-flex min-h-[44px] items-center gap-1.5 sm:min-h-0 ${(themPaDuoc && !(paThu && data.themPaChan)) || (thieuMoTa && vw.canEdit) ? '' : 'ml-auto'}`} aria-expanded={!paThu}
          onClick={() => { setMoPa(paThu); if (paThu && dsPa.length === 1) setMo((m) => ({ ...m, [dsPa[0].id]: true })); }}>{paThu ? t('Xem PA') : t('Thu gọn')} <MuiChev noi nho mo={!paThu} /></button>}
      </p>
      {/* Thu thì ẩn, không gỡ: thẻ PA còn vẽ phần của nó ở bước Kết quả. */}
      <div className="ds-pa" hidden={paThu}>
        {themPa && themPaDuoc && (
          <div className="the-pa mo moi-doi" data-pa-moi>
            <div className="pa-dau" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}><span className="ten-pa py-1 text-[14px] font-semibold">{t('PA mới')}</span></div>
            <div className="pa-than">
              <KhungTrongThe.Provider value>
                <ThemPaPanel caseId={data.id} studentId={data.student?.id} coPaBatBuoc={coPaBatBuoc} giaoCho={nguoiViec} onClose={() => setThemPa(false)}
                  hanLapPa={canDong && data.viecTiep?.loaiHan === 'lap-pa' && data.viecTiep.han ? ngan(data.viecTiep.han) : dsPa.length ? null : undefined}
                  onSaved={(x) => { setThemPa(false); setMoPa(true); if (x?.paId) setVuaDoi({ paId: x.paId, chu: x.chu, hoanTac: x.hoanTac }); if (x) bao?.daLuu(x);
                    /* N273 (PR-60): báo kèm id PA mới (không thuộc danh sách việc) — khung nhóm Kết quả PA không ✓ nhầm PA đang chọn ("còn n/N" không tụt). */
                    reload(); onChanged?.(x?.paId ?? -1); }} />
              </KhungTrongThe.Provider>
            </div>
          </div>
        )}
        {dsPa.length === 0 && !(themPa && themPaDuoc) && !theXoa && (
          <div className="rong-pa"><span>{t('Chưa có PA.')}{canDong && data.viecTiep?.loaiHan === 'lap-pa' && data.viecTiep.han ? <> {t('Case cần ít nhất 1 PA trước')} <b>{t('hạn {ngay}', { ngay: ngan(data.viecTiep.han) })}</b>.</> : null}</span></div>
        )}
        {dsThe}
      </div>
    </div>
  );

  const ttKq = !dsKq.length ? 'cho' : !canDong ? 'xong' : Object.values(form).some(laFormKq) ? 'dang' : ttPa !== 'xong' ? 'cho' : dsKq.some((x) => x.status === 'started' || x.status === 'planned') ? 'dang' : 'xong';
  const kqMuc = (
    <div className="muc cs-buoc" data-tt={ttKq} data-ket-qua>
      <p className="muc-h">{t('Kết quả')}{!dsKq.length && <span className="muc-phu">{canDong ? t('sau khi có phương án') : t('Chưa có')}</span>}</p>
      <div className="ds-pa scroll-mt-12" ref={setOKq} />
    </div>
  );

  /* ─── Kết luận: Chốt Case luôn thấy với người có quyền ([XM5]); bị chặn = mờ + lý do cạnh nút + ⓘ (thay dòng khoá đỏ). */
  const ht = data.hoanThanh ?? null;
  const chan = data.closeBlockers ?? [];
  const paBatBuoc = ht?.an ? (data.interventions ?? []).find((x: any) => x.batBuoc && (x.status === 'planned' || x.status === 'started')) ?? null : null;
  const lyNgan = ht?.an && ht.dong
    ? (paBatBuoc ? (() => {   // chủ SP 08/12: nói rõ chờ gì + tới khi nào — "được khi PA Bổ trợ xong · đến Cuối khoá (W2 OCT)"
      const mt = /^đến (MT\d+(?: · .+)?)$/.exec(paBatBuoc.mocChu ?? '')?.[1];
      if (mt) return t('Khi có điểm {x}', { x: mt });
      const m = paBatBuoc.mocChu ? dich(paBatBuoc.mocChu).split(' · ') : [];
      const moc = m.length > 1 ? `${m[0]} (${m.slice(1).join(', ')})` : m[0] ?? null;
      const ten = dich(INTERVENTION_KIND_LABEL[paBatBuoc.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? paBatBuoc.kind);
      return moc ? t('được khi PA {ten} xong · {moc}', { ten, moc }) : t('được khi PA {ten} xong', { ten });
    })() : dich(ht.dong))
    : chan.length ? lyDoNgan(chan[0]) : null;
  const toiPa = (id: number) => { setMoPa(true); setMo((m) => ({ ...m, [id]: true })); setTimeout(() => box.current?.querySelector<HTMLElement>(`[data-pa-id="${id}"]`)?.scrollIntoView({ block: 'center' })); };
  const hienHoanThanh = canDong && !!vw.canClose && !data.sos?.tam;
  /* Rà #2542: mục ⋯ "Không cần theo dõi…" = CÙNG điều kiện nút cũ trong thân (kể cả không có form Xác nhận PA đang mở — form đó đã có nút này). */
  const coKtd = hienHoanThanh && !!data.sos?.fromSos && !data.sos?.choDuyetKhongTheoDoi && !formXacNhanMo && !data.yeuCauKetThuc;
  useEffect(() => { hanhDong?.baoKtd?.(coKtd); }, [coKtd]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Đợt 39b (N494, khung v75): form kết quả cuối đang mở có Chốt Case · Tiếp tục theo dõi → Kết luận không có nút thứ hai (N116: một chỗ chốt Case). */
  const chonOCuoi = (data.interventions ?? []).some((iv: any) => form[iv.id] === 'ghi' && iv.lanCuoi && iv.kind !== 'bo_tro_mien_phi' && !iv.gvCuCuoi && paCuoiHoanThanh(data, iv.id));
  const diemChot = docDiemChot(data.diemChot);
  const tuChoiKt = data.tuChoiKetThuc ? <p className="m-0 mt-1 text-[13px]"><b className="font-semibold text-late">{t('{ten} từ chối', { ten: data.tuChoiKetThuc.nguoi ?? 'Head' })}</b>{data.tuChoiKetThuc.lyDo ? `: “${data.tuChoiKetThuc.lyDo}”` : ''}</p> : null;
  const ketLuan = !canDong ? (
    <div className="muc cs-buoc" data-tt="xong" data-ket-luan>
      <p className="muc-h">{t('Chốt Case')}</p>
      <dl className="fld">
        <dt>{t('Cả Case')}</dt>
        <dd>{data.outcomeLabel ? <span className={`ket ${LOP_KET[CASE_OUTCOME_TONE[data.outcome as keyof typeof CASE_OUTCOME_TONE] ?? 'muted'] ?? 'cd'}`}>{dich(data.outcomeLabel)}</span> : <span>{t('Đã kết luận')}</span>}
          <span className="text-[13px] text-slate-300">{data.outcomeNote && <ChuDich ngoac chu={data.outcomeNote} nguon={{ bang: 'sos_cases', id: data.id, cot: 'outcome_note' }} />}{data.closedAt ? ` · ${t('kết thúc theo dõi {tuanLich}', { tuanLich: tuanLich(data.closedAt, homNay) })}` : ''}</span></dd>
        {diemChot && <><dt>{t('Đánh giá sau Case')}</dt><dd className="diem-chot"><b className="font-bold">{t('Band')} {diemChot.band}</b>{diemChot.goc && <span className="text-[13px] text-slate-300">{dichDu(diemChot.goc)}</span>}</dd></>}
      </dl>
      {vuaHt && <DaiVuaDoi x={{ paId: 0, ...vuaHt }} onHoanTac={() => { setVuaHt(null); setHoanThanh(!!chotVuaGhi.current); veMo(); }} />}
      <MoLaiCase data={data} onXong={() => { setVuaHt(null); chotVuaGhi.current = null; veMo(); }} />
    </div>
  ) : data.yeuCauKetThuc ? (
    /* Đợt 54 (N517 ②): xin Chốt Case, chờ Head. Head duyệt ngay ở đây; người khác thấy đang chờ, người gửi Rút được. */
    <div className="muc cs-buoc" data-tt="cho" data-ket-luan>
      <p className="muc-h">{t('Chốt Case')}</p>
      {vw.canApprove ? <TheYeuCau gon yc={data.yeuCauKetThuc} onXong={lamMoi} /> : <ChoHead chu={t('Chờ Head duyệt chốt Case')} yc={data.yeuCauKetThuc} onXong={lamMoi} />}
    </div>
  ) : hoanThanh ? (
    <div className="muc cs-buoc" data-tt="dang" data-ket-luan>
      <p className="muc-h">{t('Chốt Case')}</p>
      {tuChoiKt}
      <KhungTrongThe.Provider value>
        <HoanThanhCasePanel caseId={data.id} dien={data.tuChoiKetThuc?.dien} category={data.category} ratio={!!data.ratio}
          paGanNhat={(() => { const f = (data.followups ?? []).find((x: any) => x.outcome); return f ? outcomeLabelFor(f.outcome) : null; })()}
          ketLuanSan={(data.followups ?? []).find((x: any) => x.outcome && x.note)?.note ?? null}
          soPaChay={(data.interventions ?? []).filter((x: any) => x.status === 'planned' || x.status === 'started').length}
          choHead={vw.canApprove ? 0 : (data.interventions ?? []).filter((x: any) => x.status === 'started').length}
          truocLuu={giuNhapDo} giu={chotVuaGhi} onClose={() => { chotVuaGhi.current = null; setHoanThanh(false); }} onSaved={(x) => { setHoanThanh(false); dongForm(); setVuaHt(x ?? null); lamMoi(); }} />
      </KhungTrongThe.Provider>
    </div>
  ) : hienHoanThanh && choXacNhan && !ktd ? (
    /* Chủ SP 08/12: Case chưa xác nhận → ③ chỉ nói bước kế, không nút mờ + câu chặn khó hiểu. */
    <div className="muc cs-buoc" data-tt="cho" data-ket-luan>
      <p className="muc-h">{t('Chốt Case')}<span className="muc-phu">{t('sau khi xác nhận Case và PA có kết quả')}</span></p>
    </div>
  ) : hienHoanThanh && formXacNhanMo && lyNgan && !ktd ? (
    /* Góp ý GV 03/12 C (v33 c1): đang Xác nhận PA, Chốt Case còn bị chặn → ③ chỉ tiêu đề (chưa bấm được thì không vẽ nút); Không cần theo dõi ở ⋯. */
    <div className="muc cs-buoc" data-tt="cho" data-ket-luan>
      <p className="muc-h">{t('Chốt Case')}<span className="muc-phu">{t('sau kết quả PA')}</span></p>
    </div>
  ) : hienHoanThanh ? (
    <div className="muc cs-buoc" data-tt={!lyNgan && ttKq === 'xong' ? 'dang' : 'cho'} data-ket-luan>
      <div className="muc-h">{t('Chốt Case')}<span className="phai-h ket-luan">
        {chonOCuoi ? <span className="text-[13px] text-slate-400">{t('Chọn ở kết quả cuối')}</span> : lyNgan ? (
          <LyDoChan id={`ly-kl-${data.id}`} nut={t('Chốt Case')} ngan={lyNgan} onBam={() => setHoanThanh(true)} chiTiet={<>
            {ht?.an && ht.dong && <p className="m-0">{dich(ht.dong)}</p>}
            {chan.map((x) => <p key={x} className="m-0">{dich(x)}</p>)}
            <p className="m-0">{t('PA còn mở sẽ kết thúc · Mở lại Case thì PA mở lại.')}</p>
            {paBatBuoc && <button type="button" className="link-nho mt-1.5" onClick={() => toiPa(paBatBuoc.id)}>{t('Tới PA {ten} ↑', { ten: dich(INTERVENTION_KIND_LABEL[paBatBuoc.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? paBatBuoc.kind) })}</button>}
          </>} />
        ) : <button type="button" className={`btn btn-sm min-h-[44px] sm:min-h-0 ${hanHetPa ? '' : 'btn-primary'}`} onClick={() => setHoanThanh(true)}>{t('Chốt Case')}</button>}
        {/* G2-10: form Xác nhận PA đang mở đã có "Không cần theo dõi…" — không hiện nút thứ hai cùng việc. */}
        {!hanhDong && data.sos?.fromSos && !data.sos?.choDuyetKhongTheoDoi && !ktd && !formXacNhanMo && (
          <button type="button" className={NUT_MO} onClick={() => setKtd(true)}>{t('Không cần theo dõi…')}</button>
        )}
      </span></div>
      {tuChoiKt}
      {ktd && <KhongTheoDoiForm caseId={data.id} onClose={() => setKtd(false)} onDone={() => { setKtd(false); lamMoi(); }} />}
    </div>
  ) : <div className="muc cs-buoc" data-tt="cho" data-ket-luan><p className="muc-h">{t('Chốt Case')}</p></div>;

  return (
    <NhapDoCuaCase.Provider value={nhapDo}><div ref={box} className="cs-than">
      {vw.canEdit && <GhiVaoLtCu className="mt-3" />}
      {/* N71 · N207 ②: người xem còn ghi được kết quả một PA (GV cũ ghi nốt, người giữ việc lúc hạn — N83) — không nói "chỉ người phụ trách làm được" (sai với nút đang có). Đợt 61: GVCN kết thúc sớm được PA cũng vậy. */}
      {data.banGiao ? <KhoiBanGiao data={data} toi={toi} onDoi={(d) => nhan(d, true)} />
        : !vw.canEdit && canDong && !s && !(data.interventions ?? []).some((x: any) => x.gvCuCuoi || x.ghiDuoc || nutDongPa(x, { ...vw, caseXong: false }).ketThuc) && <p className="bao-chi-xem m-0 mt-4">{chuAiLamDuoc(data.owner)}</p>}
      {data.status !== 'done' && (() => { const od = [...(data.milestones ?? [])].reverse().find((m) => m.kind === 'overall_dat'); return od ? (
        <p className="m-0 mt-3 rounded-lg bg-ok-bg px-3 py-2 text-[13px] text-ok">{t('Overall {x} đã đạt — xem và Chốt Case', { x: od.dot ?? (od.attemptNo ? `MT${od.attemptNo}` : '') })}</p>
      ) : null; })()}
      {dauKhoi && !dauKhoi.an && (
        <div className="kgv mt-4">
          <div className="kgv-o kgv-pt"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt"><PhuTrach data={data} toi={toi} onDoi={nhan} reload={reload} /></span></div>
          {tdDau?.theoDoi && <div className="kgv-o kgv-theo">{tdDau.theoDoi}</div>}
          <div className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span><span className="kgv-gt">{dauKhoi.han ?? <OTrong />}<NutKhanDong /></span></div>
        </div>
      )}
      <DongDoiGv data={data} />
      {dauKhoi && !dauKhoi.an && dauKhoi.sau}
      {/* CV-3 (N106): MỘT mạch ① Case → ② Phương án → ③ Kết quả → ④ Chốt Case (N521) — vòng số / ✓ theo chặng (`data-tt`). */}
      {data.yeuCauCase && !vw.canApprove && <div className="muc"><ChoHead chu={t('Chờ Head duyệt không theo dõi')} yc={data.yeuCauCase} onXong={lamMoi} /></div>}
      <KyNangMau.Provider value={data.topic ?? null}><div className="cs-mach">
        {caseMuc}
        {paMuc}
        {kqMuc}
        {ketLuan}
      </div></KyNangMau.Provider>
      {tuyen && <div className="pb-2 pt-4">{tuyen}</div>}
      <div className="muc !pt-2"><BinhLuanViec loai="case" id={data.id} /></div>
      <div className="muc !pt-2">
        {/* GD-7 (GD-4c H4 — một kiểu lịch sử): gập "Lịch sử · n" chung; dòng giữ nội dung riêng của Case (điểm, SOS, Xoá kết quả, sửa xem lại). */}
        <LichSuGap so={lichSu.length} className="mb-2">
            <ol className="lsc">
              {gomLichSu(lichSu).map((n) => ('moc' in n ? <DongMoc key={n.moc.key} m={n.moc} homNay={homNay} ngan={ngan} /> : (
                <li key={n.ds[0].key} className="lsc-nhom">
                  <p className="lsc-ten" title={n.moTa}><b>{n.ten}</b>{n.moTa && <span>{n.moTa}</span>}</p>
                  <ol>{n.ds.map((m) => <DongKetQua key={m.key} f={m.kq} homNay={homNay} ngan={ngan} ct={data.chuongTrinh ?? null} lamMoi={lamMoi} />)}</ol>
                </li>
              )))}
            </ol>
        </LichSuGap>
        <div className="pt-1">
          <BangChung ownerType="sos_case" ownerId={data.id} canEdit={vw.canEdit} tieuDe={`${t('Bằng chứng')} · ${(bc.data?.rows as TepO[] | undefined)?.filter(laTepDong).length || t('chưa có')}`} onChanged={bc.reload} />
        </div>
        {/* L53 (ảnh 6, 7): Nhật ký (người giao · theo dõi · lịch sử) ở CUỐI panel, sau Bằng chứng — mọi nơi mở Case. */}
        {tdDau?.nhatKy && <div className="pt-2">{tdDau.nhatKy}</div>}
      </div>
      <XoaCase data={data} toi={toi} onXong={lamMoi} onDaXoa={onDaXoaCase} ngoai={hanhDong ? { bam: hanhDong.hd === 'xoa', xong: hanhDong.xong } : null} />
    </div></NhapDoCuaCase.Provider>
  );
}

/** Lý do ngắn cạnh nút từ câu chặn của máy chủ (`closeBlockers`) — không tính lại luật. */
function lyDoNgan(x: string): string {
  if (/^Case chưa có phương án/.test(x)) return t('cần ít nhất 1 PA');
  const a = /^(\d+) phương án đang chờ Head duyệt/.exec(x);
  if (a) return t('{n} PA chờ Head duyệt', { n: a[1] });
  const b = /^(\d+) phương án chưa cập nhật kết quả cuối/.exec(x);
  if (b) return t('{n} PA chưa có kết quả cuối', { n: b[1] });
  return dich(x);
}

/** Phụ trách (v16 c1 · c2): CHỈ Head / QT (N154, `doiChu`) bấm tên → hộp chọn ngay dưới, lưu ngay, "✓ Đã đổi · Hoàn tác"; người khác thấy chữ thường. */
function PhuTrach({ data, toi, onDoi, reload }: { data: CaseDetail; toi: number | null; onDoi: (d: CaseDetail) => void; reload: () => void }) {
  const [moHop, setMoHop] = useState(false);
  const [daDoi, setDaDoi] = useState<{ cu: number | null; ten: string } | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const bao = useContext(BaoLuuCase);
  const duoc = !!data.doiChu?.duoc;   // RKC-2b: Case đã đóng cũng đổi người được (máy chủ quyết)
  const ten = data.owner ?? t('Chưa có');
  const tim = useTimNguoi(data.doiChu?.ungVien, data.doiChu?.branchId);   // PR-83: mọi tài khoản còn làm việc, GV của HV lên đầu
  const doi = async (id: number, cu: number | null) => {
    setLoi(null); bao({ tt: 'dang' });
    const d = await api.post<CaseDetail>(`/cases/${data.id}/nguoi-phu-trach`, { ownerId: id, ownerCu: cu });
    bao({ tt: 'da', luc: gioLuu() });
    if (d && (d as any).id) onDoi(d); else { reload(); invalidate('/my-work'); }
  };
  const chon = async (id: number, tenMoi: string) => {
    const cu = data.ownerUserId ?? null;
    setMoHop(false);
    if (id === cu) return;
    try { await doi(id, cu); setDaDoi({ cu, ten: tenMoi }); }
    catch (e: any) { bao({ tt: 'loi' }); setLoi(e?.message ?? t('Không lưu được')); if (e instanceof ApiError && e.status === 409) reload(); }
  };
  return (
    <>
      <GiaTriSua kieu="chon" nhan={t('Đổi người phụ trách')} sua={duoc} mo={moHop} onClick={() => setMoHop(!moHop)}>
        <NguoiAnh id={data.ownerUserId} ten={ten} />{data.ownerUserId && data.ownerUserId === toi ? <span className="ban"> ({t('bạn')})</span> : null}
      </GiaTriSua>
      {daDoi && !moHop && <DaDoi key={daDoi.ten} chu={t('Đã đổi')} hoanTac={daDoi.cu ? () => doi(daDoi.cu!, data.ownerUserId ?? null) : undefined} onXong={() => setDaDoi(null)} />}
      {loi && <span role="alert" className="basis-full text-[13px] text-bad">⚠ {loi}</span>}
      {moHop && (
        <div className="w-full basis-full"><div className="sm:max-w-[340px]">
          <ChonNguoi nhom="giao_vien" choToi={false} choNgoai={false} tuMo ariaLabel={t('Người phụ trách')} tim={tim}
            value={data.ownerUserId ? { kieu: 'tai_khoan', id: data.ownerUserId, ten } : null}
            onChange={(v) => { if (v?.kieu === 'tai_khoan') void chon(v.id, v.ten); else setMoHop(false); }} />
        </div></div>
      )}
    </>
  );
}

/**
 * Nguyên nhân (v16 n1): thẻ nhóm (chính trước); người sửa được Case bấm → chọn nhóm ngay dưới (thứ tự chọn — 1 = chính), lưu khi chọn; "Khác" (Case không phải MT)
 * mở ô Ghi rõ. Case MT chưa có mô tả: nhóm giữ tạm, lưu CÙNG mô tả (`nhap`).
 */
function NguyenNhan({ data, sua, nhap, onDoi, reload, tran = false }: { data: CaseDetail; sua: boolean; nhap: { v: string[]; dat: (v: string[]) => void } | null; onDoi: (d: CaseDetail) => void; reload: () => void;
  /** CV-3 (d4): chưa có nhóm — chỉ hàng chip (chọn là lưu / giữ cùng Mô tả), không nút mở, không hộp. */ tran?: boolean }) {
  const bao = useContext(BaoLuuCase);
  const goc = [...data.issues.filter((i) => i.role === 'primary'), ...data.issues.filter((i) => i.role === 'secondary')];
  /* AUDIT-1611 B3-05: Case chưa có nguyên nhân → hàng chip mở sẵn (bỏ bấm "Sửa nguyên nhân"); chọn là lưu như cũ. */
  const [moHop, setMoHop] = useState(() => sua && !goc.length && !nhap?.v.length);
  const [v, setV] = useState<string[]>(() => nhap?.v.length ? nhap.v : goc.map((x) => x.code));
  const chinh = data.issues.find((i) => i.role === 'primary') ?? null;
  const [ghiRo, setGhiRo] = useState(chinh?.observation ?? '');
  const [loi, setLoi] = useState<string | null>(null);
  const laMt = !!data.sos?.laMt;
  const canGhiRo = !laMt && !nhap && !!v[0] && laKhac(v[0]);
  const [khac, setKhac] = useState<BanCaseMoi | null>(null);
  /* "Khác" chưa đủ chữ Ghi rõ, hoặc lưu lỗi: chọn rồi mà chưa lưu → ✕ hỏi. */
  const daLuu = useRef({ v: v.join(), ro: ghiRo.trim() });
  const thieuRo = canGhiRo && ghiRo.trim().length < KHAC_TOI_THIEU, roKhac = canGhiRo && ghiRo.trim() !== daLuu.current.ro;
  useBaoDangSua(!nhap && (v.join() !== daLuu.current.v || roKhac), !roKhac);
  /* Bấm nhóm khác lúc lần trước chưa về: chờ rồi gửi bản mới nhất theo mốc mới, không tự đụng với chính mình. */
  const dang = useRef(false), cho = useRef<[string[], string] | null>(null);
  const luu = async (nhom: string[], ro: string, luc?: string) => {
    if (nhap) { nhap.dat(nhom); return; }
    if (!nhom.length || (!laMt && laKhac(nhom[0]) && ro.trim().length < KHAC_TOI_THIEU)) return;
    if (dang.current) { cho.current = [nhom, ro]; return; }
    dang.current = true; setLoi(null); bao({ tt: 'dang' });
    let d = null as CaseDetail | null;
    try {
      for (let x: [string[], string] | null = [nhom, ro]; x; x = cho.current) {
        cho.current = null;
        const [n, r] = x;
        d = await api.patch<CaseDetail>(`/cases/${data.id}`, { luc: luc ?? data.capNhatLuc, nhom: n, ...(!laMt && laKhac(n[0]) ? { observation: r.trim() } : {}) });
        luc = d.capNhatLuc ?? undefined;
        daLuu.current = { v: n.join(), ro: r.trim() };
      }
      setKhac(null); bao({ tt: 'da', luc: gioLuu() });
    } catch (e: any) { cho.current = null; const x = xungDotCase(e); setKhac(x); bao({ tt: 'loi' }); if (!x) setLoi(e?.message ?? t('Không lưu được')); } finally { dang.current = false; }
    if (d) onDoi(d);
  };
  const hopKhac = khac && <XungDotCase ban={khac} onDe={() => void luu(v, ghiRo, khac.luc)} onLay={() => { const m = khac.nhom.map((x) => x.code); setV(m); setGhiRo(khac.moTa ?? ''); daLuu.current = { v: m.join(), ro: (khac.moTa ?? '').trim() }; setKhac(null); reload(); }} />;
  const nhanCua = (code: string) => issuesForTopic(data.topic ?? '', data.chuongTrinh ?? null).find((i) => i.code === code)?.label ?? code;
  const hien = nhap ? nhap.v.map((c) => ({ code: c, label: nhanCua(c) })) : goc.map((x) => ({ code: x.code, label: x.label }));
  if (tran) return (
    <div className="flex flex-col gap-2">
      <ChonNhom skill={data.topic ?? ''} ct={data.chuongTrinh ?? null} value={v} onChange={(x) => { setV(x); void luu(x, ghiRo); }} />
      <OKhac hien={canGhiRo} khongBaoLoi value={ghiRo} onChange={setGhiRo} goiY={t('Ví dụ: Chưa quen dạng bài mới')} onBlur={() => void luu(v, ghiRo)} />
      {thieuRo && <span className="text-[13px] text-soon">{t('Ghi rõ ít nhất {n} ký tự để lưu', { n: KHAC_TOI_THIEU })}</span>}
      {nhap && nhap.v.length > 0 && <span className="text-[13px] text-faint">{t('lưu cùng Mô tả')}</span>}
      {hopKhac}
      {loi && <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span>}
    </div>
  );
  return (
    <>
      {/* Chủ SP 06/11 (xem PR a): mỗi nhóm đã chọn MỘT hộp riêng (chính trước) — không hộp lồng thẻ; bấm hộp nào cũng mở chọn nhóm. Không quyền: chữ thường. */}
      {!hien.length ? <GiaTriSua kieu="chon" nhan={t('Sửa nguyên nhân')} sua={sua} mo={moHop} onClick={() => setMoHop(!moHop)}><span className="text-faint">{t('Chưa có')}</span></GiaTriSua>
        : !sua ? <span>{hien.map((x) => dich(x.label)).join(' · ')}</span>
        : hien.map((x, i) => (
          <GiaTriSua key={x.code} kieu="chon" nhan={t('Sửa nguyên nhân')} mo={moHop} khongDau={i < hien.length - 1} onClick={() => setMoHop(!moHop)}>{dich(x.label)}</GiaTriSua>
        ))}
      {nhap && nhap.v.length > 0 && <span className="text-[13px] text-faint">{t('lưu cùng Mô tả')}</span>}
      {chinh?.observation && !laMt && laKhac(chinh.code) && !moHop && <span className="basis-full text-[13px] text-slate-300">{t('Khác')}: {chinh.observation}</span>}
      {moHop && (
        <div className="w-full basis-full"><div className="flex flex-col gap-2 rounded-khung border p-3 sm:max-w-[420px]" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>
          <span className="text-xs font-semibold text-faint">{t('{kn} · chọn ≥ 1 (đầu tiên = chính)', { kn: data.categoryLabel ?? '' })}</span>
          <ChonNhom skill={data.topic ?? ''} ct={data.chuongTrinh ?? null} value={v} onChange={(x) => { setV(x); void luu(x, ghiRo); }} />
          <OKhac hien={canGhiRo} khongBaoLoi value={ghiRo} onChange={setGhiRo} goiY={t('Ví dụ: Chưa quen dạng bài mới')} onBlur={() => void luu(v, ghiRo)} />
          {thieuRo && <span className="text-[13px] text-soon">{t('Ghi rõ ít nhất {n} ký tự để lưu', { n: KHAC_TOI_THIEU })}</span>}
          {hopKhac}
          {loi && <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span>}
          <span className="flex justify-end"><button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={thieuRo} onClick={() => { if (canGhiRo) void luu(v, ghiRo); setMoHop(false); }}>{t('Xong')}</button></span>
        </div></div>
      )}
    </>
  );
}

/**
 * Mô tả (v16 a · b1 · b2 · b3 · k1): trống = ô trông như ô nhập (viền nhấn + "việc của bạn · hạn" khi là việc đang làm, con trỏ sẵn trong ô); có chữ = đoạn bấm được
 * (bút) → ô gõ tự lưu 15–300 / MT ≥ 10 (N35). Case MT: mô tả = quan sát của nhóm chính; Case khác: tóm tắt Case. S chấm chéo (N8 ③): nhận xét chấm chéo ngay dưới —
 * "Dùng nhận xét này" (1 bấm) hoặc gõ mô tả của mình (= Xác nhận Case, cách "viết").
 */
function MoTaCase({ data, sua, viec, tuMo, nhomNhap, onDoi, reload, onXong, tep, onDoiTep }: {
  data: CaseDetail; reload: () => void; sua: boolean; viec: ReactNode; tuMo: boolean; nhomNhap: string[]; onDoi: (d: CaseDetail) => void; onXong: () => void;
  /** N244 ④ (PR-39): tệp của Case (cùng lần đọc Bằng chứng — không request thêm) → hàng ảnh của ô Mô tả. */ tep: readonly TepO[]; onDoiTep: () => void;
}) {
  const anh = useAnhO({ ownerType: 'sos_case', ownerId: data.id, khoi: 'mo_ta', tenO: t('Mô tả'), tep, onDoi: onDoiTep });
  const laMt = !!data.sos?.laMt;
  const chinh = data.issues.find((i) => i.role === 'primary') ?? null;
  const s = data.choXacNhanS?.coTheXacNhan && data.status !== 'done' ? data.choXacNhanS : null;
  const chu = (laMt ? chinh?.observation : data.summary) ?? (chinh?.observation || '');
  const [go, setGo] = useState(() => tuMo && sua && (typeof window === 'undefined' || !window.matchMedia?.('(pointer: coarse)').matches));
  const [daXn, setDaXn] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const toiThieu = CHU_TOI_THIEU_CASE;   // #4 ngưỡng chung (trước 15) · Case MT / S cũng 8 (chủ SP 14/11, trước 10)
  /* Rà 25/11 (việc 5a): S chấm chéo chờ xác nhận — chữ đang gõ là NHÁP (không tự lưu: tự lưu 1 s từng gửi "xác nhận" với nửa câu, gửi hai lần).
     Xác nhận chỉ khi bấm "Xác nhận với mô tả này"; nháp giữ khi đóng panel hỏi "Bỏ chữ?" (`useBaoDangSua`). */
  const [nhapS, setNhapS] = useState('');
  const nS = chuThat(nhapS, MAU_MO_TA_CASE).length;
  useBaoDangSua(!!s && nS > 0);
  const vietS = async () => {
    setBusy(true); setLoi(null);
    try { await api.post(`/cases/${data.id}/xac-nhan-s`, { cach: 'viet', moTa: nhapS.trim() }); setNhapS(''); setGo(false); setDaXn(t('Đã xác nhận Case')); onXong(); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  /* N272 a2: hẹn giờ tự lưu của ô giữ `luu` cũ — đọc nhóm MỚI NHẤT qua ref; chọn thêm nhóm trong lúc đang gửi → gửi tiếp trước khi báo "Đã lưu". */
  const nhomRef = useRef(nhomNhap);
  nhomRef.current = nhomNhap;
  const luu = async (x: string, luc?: string) => {
    const nhom = nhomRef.current;
    /* Case không phải MT, nhóm "Khác": chữ Ghi rõ = chính mô tả. */
    const kem = (n: string[]) => (chinh ? {} : { nhom: n, ...(!laMt && laKhac(n[0]) ? { observation: x } : {}) });
    const body = { luc: luc ?? data.capNhatLuc, ...(laMt ? { observation: x } : { summary: x }), ...kem(nhom) };
    let d = await api.patch<CaseDetail>(`/cases/${data.id}`, body);
    if (!chinh && nhomRef.current.join() !== nhom.join() && nhomRef.current.length) d = await api.patch<CaseDetail>(`/cases/${data.id}`, { luc: d.capNhatLuc, ...kem(nhomRef.current) });
    onDoi(d);
  };
  const xacNhanS = async (cach: 'dung' | 'giu') => {
    setBusy(true); setLoi(null);
    try { await api.post(`/cases/${data.id}/xac-nhan-s`, { cach }); setDaXn(t('Đã xác nhận Case')); onXong(); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  const hoanTacS = async () => { await api.post(`/cases/${data.id}/hoan-tac-xac-nhan-s`); onXong(); };
  const o = go && s ? (
    <div className={`o-mo ${nS > TRAN_CHU.moTaCase ? 'loi' : ''}`}>
      <OMau mau={MAU_MO_TA_CASE} rows={3} autoFocus aria-label={t('Mô tả')} value={nhapS} onChange={setNhapS} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setNhapS(''); setGo(false); } }} />
      <div className="duoi-o" aria-live="polite">
        {nS > TRAN_CHU.moTaCase ? <span className="tt-luu loi">⚠ {t('Dài quá {toiDa} — rút bớt {n} ký tự để lưu', { toiDa: TRAN_CHU.moTaCase, n: nS - TRAN_CHU.moTaCase })}</span>
          : nS > 0 && nS < toiThieu ? <span className="tt-luu nhap">{t('Cần ít nhất {n} ký tự để lưu', { n: toiThieu })}</span>
          : nS > 0 ? <span className="tt-luu nhap">{t('Nháp · bấm Xác nhận để lưu')}</span> : null}   {/* PR-20b K2-05: ô trống chưa gõ không báo "nháp" */}
      </div>
    </div>
  ) : go ? (
    <OGoTuLuu dau={chu} mau={MAU_MO_TA_CASE} toiThieu={toiThieu} nhan={t('Mô tả')}
      chan={!chinh && !s && !nhomNhap.length ? t('Chọn Nguyên nhân ở trên để lưu') : null} goiY={viec} anh={anh} luu={luu} onLayMoi={reload} onDong={() => setGo(false)} />
  ) : chu && !s ? (
    sua ? <GiaTriSua kieu="chu" nhan={t('Sửa mô tả')} onClick={() => setGo(true)}><ChuDich chu={chu} nguon={laMt && chinh ? { bang: 'case_issues', id: chinh.id, cot: 'observation' } : { bang: 'sos_cases', id: data.id, cot: 'summary' }} /></GiaTriSua>
      : <MoTaGon dai={chu.length > 180}><ChuDich chu={chu} nguon={laMt && chinh ? { bang: 'case_issues', id: chinh.id, cot: 'observation' } : { bang: 'sos_cases', id: data.id, cot: 'summary' }} /></MoTaGon>
  ) : sua ? (
    /* Chip "việc của …" nằm DƯỚI ô, không trong ô: không chen chỗ chữ gợi ý (chủ SP 25/11). */
    <div className="grid w-full justify-items-start gap-1.5">
      <button type="button" className={`o-trong ${viec ? 'viec-toi' : ''}`} onClick={() => setGo(true)}>
        <span>{t('HV vướng gì ở {kn}? Gõ ở đây', { kn: data.categoryLabel ?? '' })}</span>
      </button>
      {viec}
    </div>
  ) : <span className="text-faint">{t('Chưa có')}</span>;
  return (
    <>
      {o}
      {!go && <HangAnh o={anh} coTheGo={() => sua} />}
      {daXn && <DaDoi chu={daXn} hoanTac={hoanTacS} onXong={() => setDaXn(null)} />}
      {s && (
        <div className="flex basis-full flex-col gap-2 rounded-lg border p-3" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }}>
          <span className="text-[13px] font-semibold">{t('Nhận xét chấm chéo · {ai} · {luot}', { ai: s.nguoiCham ?? O_TRONG, luot: s.luot })}</span>
          {s.nhanXet && <span className="text-sm leading-relaxed"><ChuDich ngoac chu={s.nhanXet} nguon={data.attemptId ? { bang: 'assessment_scores', id: data.attemptId, cot: 'comment', kyNang: 'speaking' } : null} /></span>}
          {/* GD-4b Q28 / Q29: dùng nhận xét người chấm (mặc định) · đang gõ mô tả của mình = viết khác. */}
          <DongQuyChe px="px-0" qc={quyCheXacNhanS(go || !s.nhanXet, s.nguoiCham, toiThieu)} />
          <span className="flex flex-wrap items-center gap-2">
            {go && <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy || nS < toiThieu || nS > TRAN_CHU.moTaCase}
              onClick={() => void vietS()}>{busy ? t('Đang lưu…') : t('Xác nhận với mô tả này')}</button>}
            {s.nhanXet && <button type="button" className={`btn btn-sm ${go ? '' : 'btn-primary'} min-h-[44px] sm:min-h-0`} disabled={busy} onClick={() => void xacNhanS('dung')}>{t('Dùng nhận xét này')}</button>}
            {chinh?.observation && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void xacNhanS('giu')}>{t('Giữ mô tả đang có')}</button>}
          </span>
          {chinh?.observation && <span className="text-[13px] text-slate-300">{t('Mô tả đang có')}: “{chinh.observation}”</span>}
          {loi && <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span>}
        </div>
      )}
    </>
  );
}

/** Mở lại Case đã hoàn thành (v16 h3) — QL / QT / người đã hoàn thành; Case hệ thống đóng nói đường mở. */
function MoLaiCase({ data, onXong }: { data: CaseDetail; onXong: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const moLai = async () => {
    setBusy(true);
    try { await api.post(`/cases/${data.id}/mo-lai`); invalidate('/cases'); invalidate('/my-work'); invalidate('/students'); toast.push('ok', t('Đã mở lại Case')); onXong(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không mở lại được')); } finally { setBusy(false); }
  };
  if (data.viewer.coTheMoLai) return <div className="ket-luan"><button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void moLai()}>{busy ? t('Đang mở lại…') : t('Mở lại')}</button></div>;
  if (data.systemCloseLabel && data.viewer.canApprove) {
    return <p className="m-0 pt-1 text-[13px] text-slate-400">{
      data.systemCloseReason === 'course_ended' ? t('Hệ thống đóng — Hoàn tác Kết thúc học để mở')
        : data.systemCloseReason === 'cho_chot_sos' ? t('Hệ thống đóng — Case mới tạo khi chốt lượt')
        : data.systemCloseReason === 'overall_dat' ? t('Hệ thống đóng — Overall đã đạt')
        : t('Hệ thống đóng · {lyDoHeThong}', { lyDoHeThong: dich(data.systemCloseLabel) })}</p>;
  }
  return null;
}

/* P1 G2-01: sau khi Case đã xoá thật chỉ tải lại danh sách Case (`/cases?`) — `/cases/:id` của chính Case vừa xoá trả 404. */
const lamMoiXoaCase = (daXoa = false) => { invalidate(daXoa ? '/cases?' : '/cases'); invalidate('/students'); invalidate('/my-work'); invalidate('/tong-quan'); invalidate('/yeu-cau'); };

/** N636: xin xoá Case — ô Lý do bắt buộc mở ngay chỗ bấm (dưới đầu panel khi bấm từ ⋯, cuối thân khi bấm nút). Thiếu chữ báo tại ô; gửi lỗi thì giữ chữ. */
export function FormXinXoaCase({ caseId, onDong, onXong }: { caseId: number; onDong: () => void; onXong: () => void }) {
  const [chu, setChu] = useState('');
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loiGui, setLoiGui] = useState<string | null>(null);
  const loi = loiLyDoBo(chu) ?? (duLyDoBuoc(chu) ? null : t('Cần ít nhất 3 chữ cái'));
  const hop = useRef<HTMLDivElement>(null);
  const [dong, hopHoi] = useDongLyDo(chu, onDong);
  const gui = async () => {
    setDaBam(true); setLoiGui(null);
    if (loi) hop.current?.querySelector('input')?.focus();   // thiếu chữ: con trỏ về ô
    if (loi || busy) return;
    setBusy(true);
    try { await api.del(`/cases/${caseId}`, { lyDo: chu.trim() }); lamMoiXoaCase(); onXong(); }
    catch (e: any) { setLoiGui(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div ref={hop} className="grid w-full gap-2 rounded-lg p-3" role="group" aria-label={t('Đề nghị Head xoá Case')} style={{ background: 'var(--surface-2)' }}>
      <b className="text-[14px]">{t('Đề nghị Head xoá Case')}</b>
      <OLyDoBo value={chu} onChange={setChu} onGui={() => void gui()} onDong={dong} goiY={t('Ví dụ: Trùng với Case đang chạy')} loi={chu || daBam ? loi : null} />
      {loiGui && <p role="alert" className="m-0 text-[13px] text-bad">{loiGui}</p>}
      <span className="flex items-center justify-end gap-1.5">
        <button type="button" className="btn btn-sm" disabled={busy} onClick={dong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => void gui()}>{busy ? t('Đang gửi…') : t('Gửi Head')}</button>
      </span>
      {hopHoi}
    </div>
  );
}

/**
 * Xoá Case (v16 f3 · g2, N37) — hàng riêng cuối thân. 'ngay': Case còn PA → hỏi MỘT lần tại chỗ nêu đúng các PA; chưa có PA → xoá luôn; xong → dải Hoàn tác (nơi gọi).
 * 'xin' (Case SOS / còn PA quy chế): "Đề nghị Head xoá Case" mở ô Lý do (`FormXinXoaCase`) → "Chờ QL duyệt xoá Case · Rút lại" (người gửi); QL mở Case: duyệt tại chỗ.
 */
function XoaCase({ data, toi, onXong, onDaXoa, ngoai = null }: { data: CaseDetail; toi: number | null; onXong: () => void; onDaXoa: (x: { thungRacId: number | null; ten: string; soPa: number }) => void;
  /** N126 ㉔: bấm từ ⋯ đầu panel — không nút trong thân; `bam` = vừa chọn mục (hỏi xác nhận nếu còn PA, không thì gửi). */
  ngoai?: { bam: boolean; xong: () => void } | null }) {
  const toast = useToast();
  const [hoi, setHoi] = useState(false);
  /* PR-80 (N285): hộp hỏi nằm cuối thân — bấm từ ⋯ thì nó ở dưới đáy panel, không ai thấy → vừa mở là cuộn vào giữa tầm nhìn. */
  const hopHoi = useRef<HTMLDivElement>(null);
  useEffect(() => { if (hoi) hopHoi.current?.scrollIntoView({ block: 'center' }); }, [hoi]);
  const [busy, setBusy] = useState(false);
  const vw = data.viewer;
  const pas = data.interventions ?? [];
  const tenCase = tenCaseHien(data).replace(/^Case /, '');   // chữ quanh nó đã có "Case"
  const gui = async () => {
    setBusy(true);
    try {
      const r = await api.del<{ thungRacId?: number }>(`/cases/${data.id}`);
      setHoi(false);
      onDaXoa({ thungRacId: r?.thungRacId ?? null, ten: tenCase, soPa: pas.length });
      lamMoiXoaCase(true);
    } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được')); } finally { setBusy(false); }
  };
  useEffect(() => {
    if (!ngoai?.bam) return;
    ngoai.xong();
    if (pas.length > 0) setHoi(true); else void gui();   // chỉ 'ngay': xin xoá từ ⋯ mở ô Lý do ở đầu panel (`NganCase`)
  }, [ngoai?.bam]);   // eslint-disable-line react-hooks/exhaustive-deps
  const the = vw.theXoa ?? null;
  if (the) {
    if (ngoai && !vw.canApprove) return null;   // Đợt 61 ý 65: mở từ ⋯ thì dòng chờ ở đầu panel (`NganCase`), đúng chỗ vừa bấm
    return (
      <div className="cuoi-case">
        {vw.canApprove ? <div className="w-full"><TheYeuCau gon yc={the} onXong={onXong} /></div> : (
          <div className="cho-xoa w-full"><span><b>{t('Chờ Head duyệt xoá Case')}</b> · {t('gửi {ngay}', { ngay: ngayNgan(the.taoLuc) })}</span>
            {the.nguoiXinId === toi && <span className="phai"><RutLai id={the.id} onXong={onXong} /></span>}</div>
        )}
      </div>
    );
  }
  if (!vw.xoa) return null;
  return (
    <div className="cuoi-case">
      {!hoi && !ngoai && <NutXoa busy={busy} onClick={() => (vw.xoa === 'xin' || pas.length > 0 ? setHoi(true) : void gui())}>{vw.xoa === 'xin' ? t('Đề nghị Head xoá Case') : t('Xoá Case')}</NutXoa>}
      {/* G2-14: lý do chặn đặt tại nút — QL đã từ chối lần xin trước. */}
      {!hoi && vw.xoa === 'xin' && vw.tuChoiXoa && (
        <span className="text-[13px] text-slate-400">{vw.tuChoiXoa.lyDo ? t('Head từ chối xoá · {lyDo}', { lyDo: vw.tuChoiXoa.lyDo }) : t('Head từ chối xoá')}</span>
      )}
      {hoi && vw.xoa === 'xin' && <FormXinXoaCase caseId={data.id} onDong={() => setHoi(false)} onXong={() => { setHoi(false); onXong(); }} />}
      {hoi && vw.xoa === 'ngay' && (
        <div ref={hopHoi} className="hoi-xoa" role="alertdialog" aria-label={t('Xoá Case')}>
          <span>{t('Xoá Case')} <b>{tenCase}</b> {t('và')} <b>{t('{n} PA', { n: pas.length })}</b> ({pas.map((x: any) => tenKhac(x) || chuMotDong(dichDu(x.description)) || dich(INTERVENTION_KIND_LABEL[x.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? x.kind)).join(', ')})? {t('Vào Thùng rác, khôi phục được.')}</span>
          <span className="hang">
            <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => setHoi(false)}>{t('Đóng')}</button>
            <button type="button" className="btn btn-sm nut-do min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void gui()}>{busy ? t('Đang xoá…') : t('Xoá Case + {n} PA', { n: pas.length })}</button>
          </span>
        </div>
      )}
    </div>
  );
}

/** Rút thẻ đang chờ; loại máy chủ hoàn tác được (`coTheHoanTac`) thì báo kèm Hoàn tác, như Rút ở Chờ duyệt. */
async function rutYeuCau(id: number, toast: ReturnType<typeof useToast>, xong?: () => void) {
  const key = `yc-rut-${id}`, lamMoi = () => { invalidate('/cases'); invalidate('/my-work'); invalidate('/yeu-cau'); };
  const kq = await api.post<{ coTheHoanTac?: boolean }>(`/yeu-cau/${id}/rut`);
  lamMoi(); xong?.();
  if (!kq?.coTheHoanTac) { toast.push('ok', t('Đã rút yêu cầu'), { key }); return; }
  toast.hoanTac(t('Đã rút yêu cầu'), async () => {
    try { await api.post(`/yeu-cau/${id}/rut/hoan-tac`); lamMoi(); xong?.(); toast.push('ok', t('Đã hoàn tác · yêu cầu về Chờ duyệt'), { key }); }
    catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
  }, { key });
}

/** "Rút lại" đề nghị xoá (XM1) — người gửi, thẻ QL chưa trả lời (`POST /yeu-cau/:id/rut`, máy chủ kiểm đúng người gửi). */
function RutLai({ id, onXong }: { id: number; onXong: () => void }) {
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const toast = useToast();
  const rut = async () => {
    setBusy(true); setLoi(null);
    try { await rutYeuCau(id, toast, onXong); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setBusy(false); }
  };
  return <>{loi && <span role="alert" className="text-[13px] text-bad">⚠ {loi}</span>}<button type="button" className="link-nho" disabled={busy} onClick={() => void rut()}>{busy ? t('Đang lưu…') : t('Rút lại')}</button></>;
}

/** N408 ②: đã gửi Head, chờ duyệt — cùng khuôn dòng "Chờ Head duyệt xoá PA"; người gửi rút được. */
export function ChoHead({ chu, yc, onXong }: { chu: string; yc: TheYeuCauDto; onXong: () => void }) {
  const toi = useSession().session?.user?.id ?? null;
  return (
    <div className="cho-xoa w-full"><span><b>{chu}</b> · {t('gửi {ngay}', { ngay: ngayNgan(yc.taoLuc) })}</span>
      {yc.nguoiXinId === toi && <span className="phai"><RutLai id={yc.id} onXong={onXong} /></span>}</div>
  );
}

/** "Xoá kết quả" (v16 d2 · n5) — cờ máy chủ `f.xoa`: 'ngay' vào Thùng rác + toast Hoàn tác; 'xin' (PA quy chế, không phụ trách Case — N420) gửi QL duyệt; đang chờ: dòng trạng thái, người xoá thẳng được vẫn có nút. Bị chặn → câu máy chủ. */
function NutXoaKetQua({ f, onXong, chiNut = false, nho = false }: { /** Chữ "Xoá" cạnh "Sửa" ở kỳ đã ghi. */ nho?: boolean; f: { id: number; xoa: 'ngay' | 'xin' | null; theXoa?: TheYeuCauDto | null }; onXong: () => void; /** N421: dòng gọi đã vẽ "Chờ Head duyệt xoá". */ chiNut?: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const cho = f.theXoa && <ChoHead chu={t('Chờ Head duyệt xoá kết quả')} yc={f.theXoa} onXong={onXong} />;
  if (!f.xoa || (cho && f.xoa === 'xin')) return chiNut ? null : cho || null;
  const lamMoi = () => { invalidate('/cases'); invalidate('/students'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/tong-quan'); onXong(); };
  const xoa = async () => {
    setBusy(true);
    try {
      const r = await api.del<{ thungRacId?: number; choDuyet?: boolean }>(`/followups/${f.id}`);
      lamMoi();
      if (r?.choDuyet) toast.push('ok', t('Đã gửi Head duyệt xoá kết quả PA'));
      else hoanTacXoa(toast, r?.thungRacId, t('Đã xoá kết quả PA'), lamMoi);
    } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được')); } finally { setBusy(false); }
  };
  const nut = nho ? <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy} title={f.xoa === 'xin' ? t('Đề nghị Head xoá kết quả') : t('Xoá kết quả')} onClick={() => void xoa()}>{busy ? t('Đang xoá…') : t('Xoá')}</button>
    : <NutXoa busy={busy} onClick={() => void xoa()}>{f.xoa === 'xin' ? t('Đề nghị Head xoá kết quả') : t('Xoá kết quả')}</NutXoa>;
  return cho && !chiNut ? <span className="flex flex-col items-start gap-2">{cho}{nut}</span> : nut;
}

/** Đợt 62b (N539 ⑥): kết quả đã xoá còn khôi phục được — ở lại thẻ PA sau khi thông báo Hoàn tác đã tắt. */
function DongDaXoaKq({ x, ngan, lamMoi }: { x: { thungRacId: number; ngay: string }; ngan: (d: string) => string; lamMoi: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const khoiPhuc = async () => {
    setBusy(true);
    try { const r = await api.post<{ caseMo?: boolean }>(`/thung-rac/${x.thungRacId}/khoi-phuc`); toast.push('ok', r?.caseMo ? chuKhoiPhucCaseMo() : t('Đã khôi phục')); lamMoi(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); setBusy(false); }
  };
  return (
    <p className="m-0 px-3.5 pb-2.5 text-[13px] text-faint" data-kq-da-xoa={x.thungRacId}>{t('Đã xoá kết quả {ngay}', { ngay: ngan(x.ngay) })} · <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void khoiPhuc()}>{busy ? t('Đang lưu…') : t('Khôi phục')}</button></p>
  );
}

/** U02 dòng 7 (N35, `00` 21 "Mô tả dài"): mô tả = đoạn trích vạch trái (`.trich`); dài ≤ 3 dòng + "Xem đầy đủ" tại chỗ — không cắt dữ liệu lưu; nút Dịch nằm trong chữ (ChuDich) như cũ. */
function MoTaGon({ dai, children }: { dai: boolean; children: ReactNode }) {
  const [du, setDu] = useState(false);
  return (
    <>
      <p className={`trich ${dai && !du ? 'trich-3' : ''}`}>{children}</p>
      {dai && (
        <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" aria-expanded={du} onClick={() => setDu(!du)}>
          {du ? t('Thu gọn') : t('Xem đầy đủ')}
        </button>
      )}
    </>
  );
}

const IC_PA = <svg viewBox="0 0 16 16" aria-hidden><path d="M4 6l4 4 4-4" /></svg>;

/**
 * THẺ PA (v16 d1 · d2 · e1–e3 · f1 · g1 · g2 · j2 · j3 · n3–n5): đầu thẻ là MỘT nút (aria-expanded) — tên · dòng phụ (quy chế · mốc · người dạy · KQ) · trạng thái
 * là NÚT LÀM VIỆC (Xác nhận PA / Ghi kết quả) khi tới việc của người xem · ▾. Thẻ mở = xem đủ + sửa từng trường tại chỗ (Nội dung ≤ 200 · Người dạy ·
 * Bắt đầu khoá khi đã có kết quả; Loại không sửa — ⓘ), Kết quả gần nhất (bấm để sửa · Xoá kết quả), Nhật ký. PA chờ xác nhận: thẻ mở CHÍNH LÀ form xác nhận.
 * Chân thẻ: Xoá PA / Đề nghị QL xoá PA (+ Rút lại) · Kết thúc sớm… · Mở lại PA · Ghi kết quả (chưa tới kỳ: mờ + "mở từ {ngày}" + Nháp kỳ này). Không ⋯, không panel lồng panel.
 */
function ThePa({ iv, data, homNay, ngan, toi, mo, setMo, form, setForm, dich: laDich, daGhi = false, vua, onHoanTac, onXongForm, onDoi, lamMoi, onDaXoa, kyNangTiep, khung = false, duoi = null, oKq = null, nhieuPa = false, choXn = false, dichKq = false, chuPb = null }: {
  /** PA khác trong Case trùng tên: vài chữ nội dung để phân biệt. */ chuPb?: string | null;
  /** N521: chỗ vẽ phần kết quả của PA (bước Kết quả); nhiều PA thì mỗi dòng mang tên PA. */ oKq?: HTMLElement | null; nhieuPa?: boolean;
  /** Bước Phương án còn chờ: bước Kết quả chưa bày nút nháp. */ choXn?: boolean; /** Mở theo việc Kết quả PA. */ dichKq?: boolean;
  /** N521: PA chờ cùng loại PA đang chạy — chỉ form xác nhận / dải vừa lưu, không vỏ thẻ; nằm trong thẻ PA đang chạy (`duoi`). */ khung?: boolean; duoi?: ReactNode;
  iv: any; data: CaseDetail; homNay: string; ngan: (d: string | null | undefined) => string; toi: number | null;
  mo: boolean; setMo: (v: boolean) => void; form: FormThe | null; setForm: (f: FormThe | null) => void;
  dich: boolean; /** N259 ②: PA đích đã ghi kết quả kỳ này — gập thì khối gọn ✓. */ daGhi?: boolean; vua: VuaDoiPa | null; onHoanTac: () => void; onXongForm: (x?: DaLuuPanel) => void;
  onDoi: (d: CaseDetail) => void; lamMoi: () => void; onDaXoa: (x: { ten: string; thungRacId: number | null }) => void;
  kyNangTiep: { ten: string; di: () => void; chu?: string } | null;
}) {
  const toast = useToast();
  const bao = useContext(BaoLuuCase);
  const [sua, setSua] = useState<'ten' | 'noiDung' | 'nguoi' | 'batDau' | null>(null);
  const [moKy, setMoKy] = useState(false);   // bước Kết quả: mở các kỳ đã ghi
  /* N244 ④ (PR-39): ảnh của ô Nội dung PA — tệp đọc cùng chi tiết Case (`iv.tep`, một câu cho mọi PA). */
  const anhPa = useAnhO({ ownerType: 'case_intervention', ownerId: iv.id, khoi: 'noi_dung', tenO: t('Nội dung PA'), tep: iv.tep ?? [], onDoi: lamMoi });
  useEffect(() => { if (!mo) setSua(null); }, [mo]);   // gập thẻ = thôi ô đang sửa (chữ đã tự lưu)
  const [busyXoa, setBusyXoa] = useState(false);
  /* N269 ④ (PTA chốt 18/12): bấm "Tải lại" sau 409 kỳ đã có người lưu → form Ghi kết quả mở lại theo kỳ của Case vừa tải (khoá theo kỳ); chữ đang gõ nằm lại nháp kỳ cũ.
     Chưa bấm thì form giữ kỳ lúc mở (N03). Giữ số kỳ lúc bấm: form mở lại MỘT lần, khi Case tải về có kỳ khác. */
  const [taiLaiKy, setTaiLaiKy] = useState<number | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const vw = data.viewer;
  const caseXong = data.status === 'done';
  const nut = nutDongPa(iv, { caseXong, coTheKetThucPa: vw.coTheKetThucPa });
  const tenLoai = dich(INTERVENTION_KIND_LABEL[iv.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? iv.kind);
  const tenThe = tenDauPa(iv.kind, iv.description);   // PA "Khác" mang tên GV đặt (Đợt 39b)
  const phanBiet = chuPb ? <span className="phu-pa chu-pb" title={chuPb}>{chuPb}</span> : null;   // hai PA cùng tên trong Case
  const tenPa = tenKhac(iv) ?? (chuMotDong(dichDu(iv.description)) || tenLoai);
  const ketQua = data.followups ?? [];
  const fGan = ketQua.find((f: any) => f.interventionId === iv.id && f.outcome) ?? null;
  const fSua = ketQua.find((f: any) => f.interventionId === iv.id && f.nextStep && f.suaDuoc) ?? null;
  const coKetQua = ketQua.some((f: any) => f.interventionId === iv.id);
  const dangChay = iv.status === 'started' || iv.status === 'planned';
  const choDuyet = iv.approvalState === 'pending';
  const xacNhanDuoc = !!(vw.canEdit && iv.awaitingConfirmation && data.sos?.hasCause) && !caseXong;
  const hanGhi = iv.actionDue && dangChay ? deadlineView({ kind: 'cap-nhat-pa', due: iv.actionDue, today: homNay, ky: iv.ky }) : null;
  const toiKy = !iv.actionDue || !!iv.gvCuCuoi || toiKyGhi(iv.actionDue, homNay, iv.ky);   // N151: như máy chủ — không hạn (Case tạm) / GV cũ ghi lần cuối (N71) không theo kỳ
  const ghiDuoc = nut.ketQua && !iv.awaitingConfirmation && !iv.chuaChay && iv.ghiDuoc !== false;
  const theXoa = iv.theXoa ?? null;
  /* N547: thẻ PA không ghi số buổi (số buổi ở từng lần Kết quả) — PA Tutor chỉ thêm tên tutor của kỳ gần nhất; có nháp → nhãn "nháp a · dd/mm". */
  const laTutor = iv.kind === 'tutor';
  const fTutor = laTutor ? ketQua.find((f: any) => f.interventionId === iv.id && (f.soBuoi != null || f.buoi?.length)) ?? null : null;
  const chuTutor = fTutor ? [...new Set((fTutor.buoi ?? []).map((b: BuoiTutor) => b.tutor).filter(Boolean))].join(', ') || null : null;
  const nhapKq = laTutor && dangChay ? iv.nhapKetQua ?? null : null;
  const chuNhap = nhapKq ? [t('nháp'), nhapKq.soBuoi != null ? t('{n} buổi', { n: nhapKq.soBuoi }) : null, ngan(nhapKq.luc)].filter(Boolean).join(' · ').replace(/^(nháp|draft) · /, '$1 ') : null;
  const all: any[] = data.interventions ?? [];
  const thayBang = iv.supersededBy && iv.closedReason ? all.find((x) => x.id === iv.supersededBy) ?? null : null;
  const thayCho = all.find((x) => x.supersededBy === iv.id && x.closedReason) ?? null;
  const tenCua = (x: any) => tenKhac(x) || chuMotDong(dichDu(x.description)) || dich(INTERVENTION_KIND_LABEL[x.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? x.kind);
  /* Thẻ PA chờ xác nhận mở = form xác nhận (điền sẵn). */
  /* PA đã hết chờ (vừa xác nhận, đang chờ Head, Hoàn tác chưa tải lại xong) → không bày form xác nhận. */
  const formHien: FormThe | null = form && !(form === 'xac-nhan' && !iv.awaitingConfirmation) ? form : mo && xacNhanDuoc ? 'xac-nhan' : null;
  /* Hoàn tác Chọn PA → form mở lại, ô đã chọn về theo nháp; bấm ô khác lúc còn hạn Hoàn tác → hoàn tác rồi mở form ở ô đó. */
  const [chonDau, setChonDau] = useState<ODaChon | null>(null);
  const hoanTacChon = (o?: ODaChon) => { setChonDau(o ?? null); onHoanTac(); if (o) setForm('xac-nhan'); };

  const mocChu = iv.chonPa?.quyChe ?? iv.mocChu;
  const phu = dongPhuPa({ quyChe: !!iv.preset, mocChu, tu: dangChay ? null : iv.startedDate, den: dangChay ? null : iv.completedDate, ketQua: null,
    nguoi: coNguoiDay(iv.kind) ? iv.performer : null, buoi: [chuTutor] }, homNay)
    .replace(/\b(KQ|W\d) /g, '$1\u00a0');   // K7: mã tuần "W5 DEC" / "KQ W2 DEC" không ngắt giữa (PR-45; PR-62 thêm "KQ")

  /* Trạng thái = nút làm việc khi tới việc của người xem; còn lại viên xám + chấm màu (V4 ③). */
  const vien = (chu: string, cham: string) => <span className="tt-pa" style={{ ['--cham' as any]: cham }}>{chu}</span>;
  const theKt = iv.theKetThuc as { id: number; lyDo: string; cuaToi: boolean } | null;   // Đợt 39b: xin Kết thúc PA, chờ Head
  const trangThai = theXoa ? vien(t('Chờ Head duyệt xoá'), 'rgb(var(--soon-rgb))')
    : iv.awaitingConfirmation ? (xacNhanDuoc && !mo ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setForm('xac-nhan')}>{iv.chonPa?.canHead ? t('Chọn PA') : t('Xác nhận PA')}</button>
      : vien(iv.chonPa ? (chiXacNhanPa(iv) ? t('Chờ xác nhận PA') : t('Chờ chọn PA')) : t('Chờ xác nhận'), 'rgb(var(--doing-rgb))'))
    : choDuyet || (iv.preset && !iv.confirmedAt && iv.status === 'planned' && iv.doiPa?.trangThai === 'cho') ? vien(t('Chờ Head duyệt'), 'rgb(var(--soon-rgb))')   // PA quy chế chưa chạy chờ QL duyệt đổi / giữ PA GV
    : iv.chuaChay ? vien(t('Chưa bắt đầu'), 'var(--text-faint)')
    : theKt ? vien(t('Chờ Head duyệt'), 'rgb(var(--soon-rgb))')
    : dangChay && iv.closedReason === 'superseded' ? vien(t('Được thay'), 'var(--text-faint)')   // N331: còn nợ kết quả cuối
    : dangChay ? vien(t('Đang chạy'), 'var(--accent)')   // hạn, nút ghi, kết quả ở bước Kết quả (N521)
    : iv.approvalState === 'declined' ? vien(t('Bị từ chối'), 'var(--text-faint)')
    : vien(t('Xong'), 'var(--text-faint)');   // N131 ④: một bộ chữ PA (Đang chạy → Xong)

  /* Sửa một trường PA tại chỗ — chỉ gửi trường đó (`thanSuaPa`), máy chủ trả Case → thay dữ liệu, không tải lại cả Case. */
  const goc = giaTriCuaPa(iv);
  const luuTruong = async (p: Partial<GiaTriPa>, ngay?: string) => {
    const v = { ...goc, ...p };
    const loiPa = loiFormPa(v, { daDay: iv.daDay ?? 0, goc });
    if (loiPa.length) throw new Error(loiPa[0].lyDo ?? loiPa[0].nhan);
    const body = thanSuaPa(v, goc, { moi: ngay ?? '', cu: iv.startedDate ?? null });
    if (!Object.keys(body).length) return;
    const d = await api.patch<CaseDetail>(`/interventions/${iv.id}`, body);
    onDoi(d);
  };
  const luuNgay = async (fn: () => Promise<void>) => {
    setLoi(null); bao({ tt: 'dang' });
    try { await fn(); bao({ tt: 'da', luc: gioLuu() }); setSua(null); } catch (e: any) { bao({ tt: 'loi' }); setLoi(e?.message ?? t('Không lưu được')); }
  };

  const xoaPa = async () => {
    setBusyXoa(true);
    try {
      const r = await api.del<{ thungRacId?: number; choDuyet?: boolean }>(`/interventions/${iv.id}`);
      lamMoiHoSoEm(data.student?.id); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/tong-quan');   // S5: xoá PA — đúng em
      if (r?.choDuyet) lamMoi(); else onDaXoa({ ten: tenPa, thungRacId: r?.thungRacId ?? null });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được')); } finally { setBusyXoa(false); }
  };
  /* Đợt 61: thao tác PA không qua form tự làm mới — Tuyến (theo `/cases`), Công việc, hồ sơ HV. */
  const lamMoiViec = () => { invalidate('/cases'); invalidate('/my-work'); lamMoiHoSoEm(data.student?.id); };
  const moLaiPa = async () => {
    try { await api.post(`/interventions/${iv.id}/hoan-tac-ket-thuc`); lamMoiViec(); toast.push('ok', t('Đã mở lại PA')); onHoanTac(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.')); }
  };

  const chung = { hocVien: data.student?.name ?? null, lop: null, onClose: () => { setForm(null); setTaiLaiKy(null); if (iv.awaitingConfirmation) setMo(false); } };
  const ghiKq = formHien === 'ghi' && !iv.miniTestHan;
  const chinhCase = data.issues.find((i) => i.role === 'primary');
  const conPaChay = (data.interventions ?? []).some((x: any) => x.id !== iv.id && x.status === 'started');
  const caseCuoi = { moTa: (data.sos?.laMt ? chinhCase?.observation : data.summary) ?? '', luc: data.capNhatLuc ?? null, vangMt: !!data.vangMt };
  /* N273 c18: "Kết thúc sớm…" của Bổ trợ miễn phí = form Kết quả ở lần cuối (Mini Test / "Không làm Mini Test"), cùng khung với Ghi kết quả. */
  const ketThucMt = formHien === 'ket-thuc-mt';
  const kieuDiem = kieuDiemCua(data.category, !!data.ratio), khoiDiem = kieuDiem && { kieu: kieuDiem, skill: data.category! };
  const formKq = laFormKq(formHien);
  const formThan = !formHien ? null : (
    <KhungTrongThe.Provider value>
      {formHien === 'xac-nhan' ? <XacNhanPaPanel key="xn" {...chung} pa={iv as PaQuyChe} data={data} onXong={onXongForm} chonDau={chonDau} />   /* N151 (chủ SP 07/12, thay RKC-2b ③): xác nhận PA trước, ghi kết quả khi tới kỳ — form xác nhận không còn lối "Ghi kết quả…" */
        : formHien === 'ghi' || ketThucMt ? (
          <GhiKetQuaPanel key={ketThucMt ? 'ket-thuc-mt' : taiLaiKy != null && (iv.cycleNo ?? 1) !== taiLaiKy ? `ghi:k${iv.cycleNo ?? 1}` : 'ghi'} ketThucNgay={ketThucMt} {...chung} caseId={data.id} studentId={data.student?.id} onSaved={(x) => { setTaiLaiKy(null); onXongForm(x); }} onTaiLai={() => setTaiLaiKy(iv.cycleNo ?? 1)}
            onXepBu={async () => { await api.post(`/interventions/${iv.id}/xep-bu`, {}); lamMoiViec(); onXongForm({ chu: t('Đã xếp bù tuần sau — hạn kỳ dời 1 tuần'), paId: iv.id, hoanTac: async () => { await api.post(`/interventions/${iv.id}/xep-bu`, { lui: true }); lamMoiViec(); } }); }} vuotLuat={!!data.viewer.canApprove} ketThucSom={!!(iv.ketThucSom ?? vw.coTheKetThucPa)}
            caseCuoi={paCuoiHoanThanh(data, iv.id) ? caseCuoi : null} conPaChay={conPaChay}
            tiep={kyNangTiep ? { ten: kyNangTiep.ten, lam: (x) => { toast.push('ok', x?.chu ?? t('Đã lưu')); lamMoi(); kyNangTiep.di(); } } : undefined} chuTiep={kyNangTiep?.chu ?? t('Lưu · kỹ năng tiếp ›')}
            diem={ketQuaGanNhat(data)} khoiDiem={khoiDiem}
            pa={{
              id: iv.id, kind: iv.kind, description: iv.description ?? null, performer: iv.performer ?? null, performerUserId: iv.performerUserId ?? null,
              actionDue: iv.actionDue ?? null, ky: iv.ky, miniTestHan: iv.miniTestHan ?? null, boConPaChay: iv.boConPaChay, miniTestTong: iv.miniTestTong ?? null, cycleNo: iv.cycleNo ?? null,
              batBuoc: !!iv.batBuoc, lanCuoi: !!iv.lanCuoi, gvCuCuoi: !!iv.gvCuCuoi, gvCuDongCase: !!iv.gvCuDongCase, mocChu: iv.mocChu ?? null, soBuoi: iv.soBuoi ?? null, daDay: iv.daDay ?? 0,
              laMacDinh: laPaMacDinh(iv), doiPaCho: iv.doiPa?.trangThai === 'cho', choXacNhan: !!iv.awaitingConfirmation,
              nhap: iv.nhapKetQua ?? null, mocQuyChe: iv.mocQuyChe ?? null,
            }} />
        ) : formHien === 'ket-thuc' ? <KetThucSom iv={iv} duyetDuoc={!!vw.canApprove} onThoi={() => setForm(null)} onXong={() => { setForm(null); lamMoi(); }} />
        : <SuaKetQuaPanel key={`sua-${formHien.suaKq}`} followupId={formHien.suaKq} {...chung} diem={ketQuaGanNhat(data)} khoiDiem={khoiDiem} kyDaGhi={kyCuaLanGhi(ketQua.find((f: any) => f.id === formHien.suaKq), homNay)} studentId={data.student?.id} caseCuoi={caseCuoi} vuotLuat={!!data.viewer.canApprove} onSaved={onXongForm} />}
    </KhungTrongThe.Provider>
  );

  const tt = (ma: typeof sua) => sua === ma;
  const fld = (
    <dl className="fld">
      <dt>{t('Loại')}</dt>
      <dd><span>{tenLoai}</span>{iv.preset && <span className="the-phu nhat">{t('theo quy chế')}{iv.mocChu ? ` · ${dich(iv.mocChu)}` : ''}</span>}
        {nut.sua && <NutLuat label={t('Đổi loại PA')}>{iv.preset ? t('Loại không sửa được. PA quy chế: Đề xuất PA khác.') : t('Loại không sửa được. Đổi loại: Ghi kết quả › Điều chỉnh › Thay PA.')}</NutLuat>}</dd>
      {iv.kind === 'other_proposal' && <>
        <dt>{t('Tên phương án')}</dt>
        <dd>{tt('ten')
          ? <OGoTuLuu mot dau={goc.ghiRo} toiThieu={KHAC_TOI_THIEU} toiDa={Math.max(TEN_PA_TOI_DA, goc.ghiRo.length)} nhan={t('Tên phương án')} luu={(x) => luuTruong({ ghiRo: x })} onDong={() => setSua(null)} />
          : <GiaTriSua kieu="go" nhan={t('Sửa tên phương án')} sua={nut.sua} onClick={() => setSua('ten')}>{goc.ghiRo || <span className="text-faint">{t('Chưa có')}</span>}</GiaTriSua>}</dd>
      </>}
      <dt>{t('Nội dung')}</dt>
      {/* Khung v75: đang ghi kết quả thì nội dung kỳ này chỉ đọc; nội dung đợt tới sửa ở Hướng cải thiện. */}
      <dd>{tt('noiDung') && !ghiKq
        ? <OGoTuLuu dau={moTaPa(iv)} mau={MAU_NOI_DUNG_PA} toiThieu={CHU_TOI_THIEU_CASE} nhan={t('Nội dung PA')} anh={anhPa} luu={(x) => luuTruong({ description: x })} onDong={() => setSua(null)} />
        : <>{iv.description
          ? <GiaTriSua kieu="chu" nhan={t('Sửa nội dung PA')} sua={nut.sua && !ghiKq} onClick={() => setSua('noiDung')}><ChuDich chu={moTaPa(iv)} nguon={{ bang: 'case_interventions', id: iv.id, cot: 'description' }} /></GiaTriSua>
          : <GiaTriSua kieu="chu" nhan={t('Sửa nội dung PA')} sua={nut.sua && !ghiKq} onClick={() => setSua('noiDung')}><span className="text-faint">{t('Chưa có')}</span></GiaTriSua>}
          <HangAnh o={anhPa} coTheGo={() => nut.sua} /></>}</dd>
      {coNguoiDay(iv.kind) && iv.performer && <>
        <dt>{nhanNguoiDay(iv.kind) === 'Người dạy' ? t('Người dạy') : t('Thực hiện')}</dt>
        <dd>
          {/* G2-09: PA không dạy (Tăng cường bài tập, Xếp tự học…) — "người thực hiện", không "người dạy". */}
          <GiaTriSua kieu="chon" nhan={nhanNguoiDay(iv.kind) === 'Người dạy' ? t('Đổi người dạy') : t('Đổi người thực hiện')} sua={nut.sua} mo={tt('nguoi')} onClick={() => setSua(tt('nguoi') ? null : 'nguoi')}>
            {iv.performer}
          </GiaTriSua>
          {tt('nguoi') && (
            <div className="w-full basis-full"><div className="sm:max-w-[340px]">
              <ChonNguoi nhom="giao_vien" studentId={data.student?.id} value={null} tuMo ariaLabel={dich(nhanNguoiDay(iv.kind))} placeholder={t('Gõ tên để tìm')}
                onChange={(x) => void luuNgay(async () => { const d = await api.patch<CaseDetail>(`/interventions/${iv.id}`, datLaiNguoi(x)); onDoi(d); })} />
            </div></div>
          )}
        </dd>
      </>}
      <dt>{t('Bắt đầu')}</dt>
      {/* RKC-2b: đổi Ngày bắt đầu cả khi đã có kết quả — máy chủ chỉ chặn ngày SAU lần ghi đầu (câu báo tại ô). */}
      <dd>{!nut.sua
        ? <span className="tabular-nums">{iv.startedDate ? (iv.completedDate ? chuKhoangPa({ startedOn: iv.startedDate, completedOn: iv.completedDate }, homNay) : `${tuanLich(iv.startedDate, homNay)} · ${ngan(iv.startedDate)}`) : O_TRONG}</span>
        : tt('batDau')
          ? <ONgay kieu="ngay" value={iv.startedDate ?? ''} ariaLabel={t('Bắt đầu')} onChange={(x) => { if (x && x !== iv.startedDate) void luuNgay(() => luuTruong({}, x)); }} />
          : <GiaTriSua kieu="go" nhan={t('Đổi ngày bắt đầu')} onClick={() => setSua('batDau')}><span className="tabular-nums">{iv.startedDate ? `${tuanLich(iv.startedDate, homNay)} · ${ngan(iv.startedDate)}` : t('Chưa đặt')}</span></GiaTriSua>}</dd>
    </dl>
  );
  /* Khung v75: các kỳ đã ghi nằm trong thẻ PA, trước form của kỳ đang ghi. Đang có form thì chỉ đọc: bấm Sửa sẽ thay form, mất chữ đang gõ. */
  const kyDaGhi = laTutor ? null : <KyDaGhi ds={ketQua.filter((f: any) => f.interventionId === iv.id && f.outcome && !(formHien && typeof formHien === 'object' && f.id === formHien.suaKq))} homNay={homNay} ngan={ngan} toi={toi}
    onSua={formHien ? undefined : (id) => setForm({ suaKq: id })} lamMoi={lamMoi} />;
  /* GD-7 (GD-4c H4): Nhật ký PA = gập "Nhật ký · n" chung, dưới các trường của PA. */
  const soNhatKy = nhatKyPa(iv, ketQua, homNay).length;
  const nhatKy = (
    <LichSuGap so={soNhatKy} tieuDe={t('Nhật ký')} className="mt-2"><div className="px-3 py-2"><NhatKyPa pa={iv} ketQua={ketQua} /></div></LichSuGap>
  );

  /* N362 mục 9: Head từ chối "Giữ PA" → bấm dòng là mở ngay ô Nội dung. */
  const vietLai = nut.sua ? () => { setMo(true); setForm(null); setSua('noiDung'); } : undefined;

  const xoaNut = theXoa ? (
    <span className="cho-xoa w-full"><span><b>{t('Chờ Head duyệt xoá PA')}</b> · {t('gửi {ngay}', { ngay: ngan(theXoa.taoLuc) })} · {t('PA vẫn chạy')}</span>
      {theXoa.nguoiXinId === toi && <span className="phai"><RutLai id={theXoa.id} onXong={lamMoi} /></span>}</span>
  ) : nut.xoa ? <NutXoa busy={busyXoa} onClick={() => void xoaPa()}>{iv.xoa === 'xin' ? t('Đề nghị Head xoá PA') : t('Xoá PA')}</NutXoa> : null;
  const chanThe = (formHien && !formKq) || (!xoaNut && !nut.ketThuc && !iv.coTheHoanTacKetThuc) ? null : (
    <div className="pa-chan">
      <span className="trai">{!(theXoa && vw.canApprove) && xoaNut}
        {nut.ketThuc && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setForm(iv.kind === 'bo_tro_mien_phi' ? 'ket-thuc-mt' : 'ket-thuc')}>{t('Kết thúc sớm…')}</button>}</span>
      {iv.coTheHoanTacKetThuc && <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void moLaiPa()}>{t('Mở lại PA')}</button>}
    </div>
  );

  /* N521: phần của PA ở bước Kết quả. Một dòng: kết quả gần nhất · hạn · nút ghi; form, các kỳ đã ghi mở ngay dưới. */
  const kqDs = ketQua.filter((f: any) => f.interventionId === iv.id && f.outcome);
  const daXoa = (data.ketQuaDaXoa ?? []).filter((x) => x.paId === iv.id);
  const phanKq = khung || !oKq || iv.awaitingConfirmation || iv.chuaChay || !((dangChay && !choDuyet) || kqDs.length || formKq || daXoa.length) ? null : createPortal(
    <section className={`the-pa ${formKq || moKy ? 'mo' : ''} ${vua?.oKq || (laDich && dichKq) ? 'moi-doi' : ''}`} data-kq-pa={iv.id} aria-label={t('Kết quả {ten}', { ten: tenThe })}>
      {!(formKq && !nhieuPa) && <div className="kq-dau">
        <div className="kq-chu">
          {nhieuPa && <><b className="ten-pa">{tenThe}</b>{phanBiet}</>}
          {fGan ? <><span className={`ket ${LOP_KET[OUTCOME_TONE[fGan.outcome as keyof typeof OUTCOME_TONE]] ?? 'cd'}`}>{dich(outcomeLabelFor(fGan.outcome))}</span><span className="phu-pa">{tuanLich(fGan.observedOn, homNay)}</span></>
            : <span className="phu-pa">{t('Chưa có')}</span>}
          {!formKq && dangChay && (data.tamDungTu && hanGhi ? <NhanTamDung tu={data.tamDungTu} /> : hanGhi?.tone === 'overdue' ? <Han loai="cap-nhat-pa" han={iv.actionDue ?? null} ky={iv.ky} />
            : hanGhi && <span className="phu-pa">{ghiDuoc && !toiKy ? `${t('mở từ {ngay}', { ngay: ngan(moGhiKqTu(iv.actionDue!, iv.ky)) })} · ` : ''}{t('hạn {ngay}', { ngay: ngan(iv.actionDue) })}</span>)}
          {chuNhap && !formKq && <span className="nhan-nhap">{chuNhap}</span>}
        </div>
        {!formKq && ghiDuoc && (toiKy || !choXn) && (toiKy
          ? <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" onClick={() => setForm('ghi')}>{iv.lanCuoi ? t('Ghi kết quả cuối') : t('Ghi kết quả')}</button>
          : <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => setForm('ghi')}>{t('Nháp kỳ này')}</button>)}
        {!formKq && kqDs.length > 0 && <button type="button" className="mui-pa" aria-expanded={moKy} aria-label={moKy ? t('Gập kết quả {ten}', { ten: tenThe }) : t('Mở kết quả {ten}', { ten: tenThe })} onClick={() => setMoKy(!moKy)}>{IC_PA}</button>}
      </div>}
      {/* N259 ②: lưu xong "✓ Đã lưu · Hoàn tác" 10 giây, rồi "Sửa" mở form Sửa kết quả (lần ghi gần nhất). */}
      {vua?.oKq && !formKq && <div className="px-3.5 pb-2"><DaiVuaDoi x={vua} onHoanTac={hoanTacChon} onSua={fSua ? () => setForm({ suaKq: fSua.id }) : undefined} /></div>}
      {daGhi && !vua && !formKq && fGan && (
        <p className="m-0 px-3.5 pb-2.5 text-[13px] text-faint" data-pa-da-ghi>{dangChay && iv.actionDue && !toiKy ? t('Đã ghi kết quả · kỳ sau mở từ {ngay}', { ngay: ngan(moGhiKqTu(iv.actionDue, iv.ky)) })
          : dangChay ? t('Đã ghi kết quả') : t('Đã ghi kết quả · PA đã xong')}
          {fSua && <> · <button type="button" className="link-nho min-h-[44px] sm:min-h-0" onClick={() => setForm({ suaKq: fSua.id })}>{t('Sửa')}</button></>}</p>
      )}
      {daXoa.map((x) => <DongDaXoaKq key={x.thungRacId} x={x} ngan={ngan} lamMoi={lamMoi} />)}
      {formKq ? (
        <div className="pa-than">
          {/* Khung v75: đang ghi kết quả thì nội dung PA là bảng chỉ đọc ngay trên form; xem đủ PA thì bấm thẻ ở bước Phương án. Ghi Mini Test: không bảng (chủ SP 02/12). */}
          {(ghiKq || formHien !== 'ghi') && iv.description && <div className="pt-3">
            {ghiKq && <p className="m-0 mb-2 text-[14px] font-bold text-[color:var(--text)]">{t('PA')}</p>}<BangMau hang={hangMau(moTaPa(iv), MAU_NOI_DUNG_PA)} /></div>}
          {kyDaGhi}{formThan}
        </div>
      ) : moKy && <div className="pa-than">{laTutor && fGan ? <KetQuaDaGhi ds={kqDs} fGan={fGan} homNay={homNay} ngan={ngan} ct={data.chuongTrinh ?? null} onSua={(id) => setForm({ suaKq: id })} lamMoi={lamMoi} /> : kyDaGhi}</div>}
    </section>, oKq);

  if (khung) return (
    <section className="khung-sos" aria-label={t('Xác nhận PA')} hidden={!vua && !formThan}>{vua ? <DaiVuaDoi x={vua} onHoanTac={hoanTacChon} /> : formThan}</section>
  );
  return (
    <div className={`the-pa ${mo ? 'mo' : ''} ${(vua && !vua.oKq) || (laDich && !dichKq) ? 'moi-doi' : ''}`} data-pa-id={iv.id} style={dangChay || choDuyet || vua || mo ? undefined : { opacity: 0.85 }}>
      <div className="pa-dau">
        <button type="button" className="pa-bam" aria-expanded={mo} onClick={() => { setMo(!mo); if (mo && !formKq) setForm(null); }}>
          <span className="ten-pa">{tenThe}</span>{phanBiet}
          {phu && <span className="phu-pa">{phu}</span>}
        </button>
        <span className="pa-tt">{trangThai}</span>
        <button type="button" className="mui-pa" aria-expanded={mo} aria-label={mo ? t('Gập PA {ten}', { ten: tenThe }) : t('Mở PA {ten}', { ten: tenThe })}
          onClick={() => { setMo(!mo); if (mo && !formKq) setForm(null); }}>{IC_PA}</button>
      </div>
      {vua && !vua.oKq && !mo && <div className="px-3.5 pb-2"><DaiVuaDoi x={vua} onHoanTac={hoanTacChon} /></div>}
      {duoi}
      {!mo && <DongDoiPaGon iv={iv} data={data} ngan={ngan} onDoi={lamMoi} onViet={vietLai} />}
      {mo && (
        <div className="pa-than">
          {formHien && !formKq && !iv.chonPa && iv.description && <div className="pt-3"><BangMau hang={hangMau(moTaPa(iv), MAU_NOI_DUNG_PA)} /></div>}
          {!formKq && formThan}
          {(!formHien || formKq) && <>
            {/* Head phải thấy lý do xin kết thúc ngay khi mở thẻ; người gửi thấy việc đang chờ. */}
            {theKt && <div className="pb-1 pt-2.5">{vw.canApprove && iv.yeuCau?.id === theKt.id ? <TheYeuCau gon yc={iv.yeuCau} onXong={lamMoi} />
              : <p className="cho-xoa m-0 w-full"><span className="min-w-0 whitespace-pre-line"><b>{t('Chờ Head duyệt')}</b> · {t('Kết thúc PA')} · {theKt.lyDo}</span>
                {theKt.cuaToi && <span className="phai"><RutLai id={theKt.id} onXong={lamMoi} /></span>}</p>}</div>}
            {theXoa && vw.canApprove && <div className="pt-2.5"><TheYeuCau gon yc={theXoa} onXong={lamMoi} /></div>}
            {vw.canApprove && iv.yeuCau && (iv.yeuCau.loai === 'de_xuat_pa' || iv.yeuCau.loai === 'giu_pa_gv') && <div className="pt-2.5"><TheYeuCau gon yc={iv.yeuCau} onXong={lamMoi} /></div>}
            <div className="pt-1"><DongDoiPa iv={iv} data={data} ngan={ngan} onDoi={lamMoi} onViet={vietLai} /></div>
            {fld}{nhatKy}
            {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
            {choDuyet && !(vw.canApprove && iv.yeuCau) && (
              <p className="m-0 text-xs text-slate-400">{t('Chờ Head trả lời{x}', { x: iv.approvalDue ? t(' · hạn {ngan}', { ngan: ngan(iv.approvalDue) }) : '' })}</p>
            )}
            {iv.approvalNote && <p className="m-0 border-l pl-3 text-xs text-slate-300" style={{ borderColor: 'var(--line)' }}>{t('Head{x}: {approvalNote}', { x: iv.approvedBy ? ` (${iv.approvedBy})` : '', approvalNote: iv.approvalNote })}</p>}
            <DongXinYKien x={iv.xinYKien} ngan={ngan} />
            {iv.kind === 'bo_tro' && data.boTro?.chung && data.boTro.mon.length > 1 && <p className="m-0 text-xs text-slate-400">{t('PA chung · {x}', { x: data.boTro.mon.map((m) => m.tenMon).join(', ') })}</p>}
            {(thayCho || thayBang) && <p className="m-0 text-xs text-slate-400">{[thayCho && t('Thay cho: {tenPA}', { tenPA: tenCua(thayCho) }), thayBang && t('Được thay bằng: {tenPA}', { tenPA: tenCua(thayBang) })].filter(Boolean).join(' · ')}</p>}
          </>}
        </div>
      )}
      {mo && chanThe}
      {phanKq}
    </div>
  );
}

/** "Kết quả đã ghi" trong thẻ PA Tutor (TU2-3): cùng kiểu dòng với Lịch sử của Case (N421); lần gần nhất mở sẵn. Dữ liệu Case đã nạp, 0 request thêm. */
function KetQuaDaGhi({ ds, fGan, homNay, ngan, ct, onSua, lamMoi }: { ds: any[]; fGan: any; homNay: string; ngan: (d: string | null | undefined) => string; ct: string | null;
  onSua: (id: number) => void; lamMoi: () => void }) {
  return (
    <div className="mt-3 flex flex-col gap-2">
      <p className="muc-h">{t('Kết quả đã ghi')}<span className="dem">{ds.length}</span></p>
      <ol className="lsc lsc-khung">
        {ds.map((f) => <DongKetQua key={f.id} f={f} homNay={homNay} ngan={ngan} ct={ct} moSan={f.id === fGan.id} onSua={f.suaDuoc && f.nextStep ? () => onSua(f.id) : undefined} lamMoi={lamMoi} />)}
      </ol>
    </div>
  );
}

/** Kỳ của một lần ghi kết quả. */
const kyCuaLanGhi = (f: any, homNay: string): string | null => (f ? (f.cycleDue ? kyGhiKetQua(f.cycleDue, homNay, f.ky) : tuanLich(f.observedOn, homNay)) : null);
/** Chữ có nhãn mẫu thành hàng của bảng; chữ cũ không nhãn mang tên ô (không có tên thì một ô). */
const hangMau = (chu: string | null | undefined, mau: Mau, ten: string | null = null): [string | null, ReactNode][] => tachMau(dichDu(chu ?? ''), mau).map(([n, x]) => [n ? dich(n) : ten, <ChuNhe chu={x} />]);


const SO_KY_HIEN = 3;
/** Các kỳ đã ghi của PA trong thẻ (khung v75), cũ trước mới sau; nhiều hơn ba thì gập kỳ cũ. PA Tutor dùng `KetQuaDaGhi` (có dòng tutor). */
function KyDaGhi({ ds, homNay, ngan, toi, onSua, lamMoi }: { ds: any[]; homNay: string; ngan: (d: string | null | undefined) => string; toi: number | null; /** Không có = chỉ đọc. */ onSua?: (id: number) => void; lamMoi: () => void }) {
  const [het, setHet] = useState(false);
  const hien = [...ds].reverse().slice(het ? 0 : -SO_KY_HIEN);
  return <>
    {ds.length > SO_KY_HIEN && <NutXemThem gon cl="mt-3" n={ds.length - SO_KY_HIEN} mo={het} onBam={() => setHet((x) => !x)} />}
    {hien.map((f) => {
      const chu: [string, string | null, string][] = [[f.id, f.noiDungKy, 'noi_dung_ky'], [f.id, f.note, 'note'], [f.id, f.remainingIssue, 'remaining_issue'], [f.id, f.decisionNote, 'decision_note']];
      return (
        <section key={f.id} className="ky-da-ghi" data-ky-da-ghi={f.id}>
          <div className="ky-dau"><b>{kyCuaLanGhi(f, homNay)}</b><span>{dich(outcomeLabelFor(f.outcome))}</span>
            {f.nextStep && <span>{dich(NEXT_STEP_LABEL[f.nextStep as keyof typeof NEXT_STEP_LABEL] ?? f.nextStep)}</span>}
            {onSua && <span className="nut">{f.suaDuoc && f.nextStep && <button type="button" className="link-nho min-h-[44px] sm:min-h-0" onClick={() => onSua(f.id)}>{t('Sửa')}</button>}<NutXoaKetQua f={f} onXong={lamMoi} chiNut nho /></span>}
          </div>
          <BangMau hang={[...hangMau(f.noiDungKy, MAU_NOI_DUNG_PA, t('Nội dung')), ...hangMau(f.note, MAU_KET_QUA_PA, t('Nhận xét')),
            ...((f.bai ?? []) as DongBai[]).map((b): [string, ReactNode] => [b.bai || t('Bài đã làm'), b.kq || '–']),
            ...(f.remainingIssue ? [[t('Còn tồn / Ghi chú'), <ChuNhe chu={f.remainingIssue} />] as [string, ReactNode]] : []),
            ...(f.decisionNote ? [[f.nextStep === 'ask_manager' ? t('Cần Head giúp gì') : t('Lý do'), <ChuNhe chu={f.decisionNote} />] as [string, ReactNode]] : [])]} />
          {chu.map(([id, x, cot]) => <p key={cot} className="m-0 mt-1 whitespace-pre-line text-[13px] empty:hidden"><ChuDich anGoc chu={x} nguon={{ bang: 'case_followups', id: Number(id), cot }} /></p>)}
          <p className="m-0 mt-1.5 text-[13px] text-slate-400">{[f.soBuoi != null ? abBuoi(f.soBuoi, f.buoiDuKien) : null, f.observerName ? `${t('{ten} ghi', { ten: f.observerName })} ${ngan(f.observedOn)}` : ngan(f.observedOn),
            f.nguoiDay ? t('Người dạy: {nguoiDay}', { nguoiDay: f.nguoiDay }) : null].filter(Boolean).join(' · ')}</p>
          {f.theXoa && <p className="m-0 mt-1 flex flex-wrap items-center gap-2 text-[13px]"><b className="text-soon">{t('Chờ Head duyệt xoá')}</b><span className="text-slate-400">{t('gửi {ngay}', { ngay: ngayNgan(f.theXoa.taoLuc) })}</span>{f.theXoa.nguoiXinId === toi && <RutLai id={f.theXoa.id} onXong={lamMoi} />}</p>}
        </section>
      );
    })}
  </>;
}

/** Thẻ gập: đề xuất đổi PA đang chờ vẫn thấy ("Chờ duyệt đổi PA → …") — mở thẻ thấy đủ + Rút. */
function DongDoiPaGon({ iv, ngan, onViet }: { iv: any; data: CaseDetail; ngan: (d: string | null | undefined) => string; onDoi: () => void; onViet?: () => void }) {
  const d = iv.doiPa as { trangThai: 'cho' | 'tu_choi'; loaiMoi: string; guiLuc: string; giuPaGv?: boolean } | null;
  if (!d) return null;
  const tenMoi = dich(INTERVENTION_KIND_LABEL[d.loaiMoi as keyof typeof INTERVENTION_KIND_LABEL] ?? d.loaiMoi);
  return (
    <p className="m-0 px-3.5 pb-2 text-[13px] text-slate-300">
      {d.trangThai === 'cho' ? <>{d.giuPaGv ? <>{t('Chờ Head duyệt')} · {t('Giữ')}</> : <>{t('Chờ duyệt đổi PA')} →</>} <b className="font-semibold text-slate-100">{tenMoi}</b> · {t('gửi {ngay}', { ngay: ngan(d.guiLuc) })}</>
        : d.giuPaGv ? <VietLaiPa onViet={onViet} /> : <b className="font-semibold text-late">{t('Head từ chối đổi PA')}</b>}
    </p>
  );
}

/** N362 mục 9: Head từ chối "Giữ PA khác quy chế" — PA quy chế chạy với nội dung mẫu, chờ người dạy viết lại (dấu hết khi nội dung đổi). */
function VietLaiPa({ onViet }: { onViet?: () => void }) {
  return <><b className="font-semibold text-late">{t('Head từ chối')}</b> · {onViet
    ? <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={onViet}>{t('viết lại nội dung')}</button> : t('viết lại nội dung')}</>;
}

/**
 * "Kết thúc sớm…" (v16 j3, OV-13a C): lý do ≥ 10 ngay trong thẻ → Kết thúc PA · toast Hoàn tác (như cũ) + "Mở lại PA" về sau.
 * Đợt 39b (N495 ⑮): không phải Head thì gửi Head duyệt, PA vẫn chạy; Hoàn tác = Rút. Chốt Case làm ở Kết luận, không kèm ở đây (N494).
 */
function KetThucSom({ iv, duyetDuoc, onThoi, onXong }: { iv: any; duyetDuoc: boolean; onThoi: () => void; onXong: () => void }) {
  const toast = useToast();
  const [lyDo, setLyDo, daLuuLyDo] = useNhap(`ket-thuc-som:${iv.id}`, '');
  const [thu, setThu] = useState(false);
  const [busy, setBusy] = useState(false);
  const ngan = lyDo.trim().length < LY_DO_KET_THUC_PA_TOI_THIEU;
  useBaoDangSua(!!lyDo.trim());
  const key = `ket-thuc-pa-${iv.id}`;
  const lamMoi = () => { invalidate('/cases'); invalidate('/students'); invalidate('/my-work'); invalidate('/yeu-cau'); invalidate('/tong-quan'); };
  const ketThuc = async () => {
    setThu(true);
    if (ngan) return;
    setBusy(true);
    try {
      const ct = await api.post<CaseDetail>(`/interventions/${iv.id}/ket-thuc`, { lyDo: lyDo.trim() });
      daLuuLyDo(lyDo);
      const the = (ct.interventions ?? []).find((x: any) => x.id === iv.id)?.theKetThuc as { id: number; cuaToi: boolean } | null | undefined;
      if (the) {
        lamMoi();
        if (!the.cuaToi) toast.push('ok', t('Đã gửi Head duyệt'), { key });   // nối lý do vào thẻ người khác đã gửi: chỉ người gửi rút được
        else toast.hoanTac(t('Đã gửi Head duyệt'), async () => {
          try { await api.post(`/yeu-cau/${the.id}/rut`); traLaiO(`ket-thuc-som:${iv.id}`, lyDo); lamMoi(); toast.push('ok', t('Đã rút yêu cầu'), { key }); }
          catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
        }, { key });
        onXong();
        return;
      }
      lamMoi();
      toast.hoanTac(t('Đã kết thúc PA'), async () => {
        try {
          await api.post(`/interventions/${iv.id}/hoan-tac-ket-thuc`);
          traLaiO(`ket-thuc-som:${iv.id}`, lyDo); lamMoi(); toast.push('ok', t('Đã mở lại PA'), { key });
        } catch (e: any) { toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key }); }
      }, { key });
      onXong();
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }   // lỗi: giữ chữ đang gõ
  };
  return (
    <div className="flex flex-col gap-3 pt-3">
      <p className="muc-h m-0">{t('Kết thúc PA sớm')}</p>
      <Truong nhan={t('Lý do')} batBuoc loi={thu && ngan ? t('Ít nhất {n} ký tự', { n: LY_DO_KET_THUC_PA_TOI_THIEU }) : null}>
        <textarea className="field w-full" rows={2} maxLength={500} value={lyDo} onChange={(e) => setLyDo(e.target.value)} autoFocus />
      </Truong>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn min-h-[44px] sm:min-h-0" disabled={busy} onClick={onThoi}>{t('Đóng')}</button>
        <button type="button" className={`btn ${duyetDuoc ? 'nut-do' : 'btn-primary'} min-h-[44px] sm:min-h-0`} disabled={busy} onClick={() => void ketThuc()}>{busy ? t('Đang lưu…') : duyetDuoc ? t('Kết thúc PA') : t('Gửi Head duyệt')}</button>
      </div>
    </div>
  );
}

/** Mockup `.ket`: tone kết quả (OUTCOME_TONE) → lớp chip — tiến bộ rõ xanh · một phần / không đổi vàng · kém hơn đỏ · chưa đủ dữ liệu xám. */
const LOP_KET: Record<string, string> = { ok: 'tb', warn: 'mp', danger: 'ko', muted: 'cd' };

/** "✓ Đã thêm PA · Hoàn tác" ngay trong thẻ PA vừa đổi (Q1) — Hoàn tác 10 giây, gọi đường đảo của form (máy chủ kiểm lại quyền + thời gian). */
function DaiVuaDoi({ x, onHoanTac, onSua }: { x: VuaDoiPa; onHoanTac?: (o?: ODaChon) => void; onSua?: () => void }) {
  const [con, setCon] = useState(!!x.hoanTac);
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  /* PR-62 (PR-55): thêm PA ở cuối thân dài → dòng xác nhận nằm ngoài tầm nhìn; cuộn tới (gần nhất) để thấy "✓ … · Hoàn tác". */
  const dong = useRef<HTMLParagraphElement>(null);
  useEffect(() => { dong.current?.scrollIntoView({ block: 'nearest' }); }, [x]);
  useEffect(() => {
    if (!con) return undefined;
    const h = setTimeout(() => setCon(false), 10_000);
    return () => clearTimeout(h);
  }, [con]);
  /* VIEC-XONG-AN: báo đường đảo cho dải dòng vừa xong ở Công việc (cùng `useHoanTac`). */
  const bao = useContext(BaoHoanTac);
  useEffect(() => { if (con && x.hoanTac) bao?.(x.hoanTac); }, [con]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bam = async (o?: ODaChon) => {
    setBusy(true); setLoi(null);
    try { await x.hoanTac!(); bao?.(null); onHoanTac?.(o); } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); setBusy(false); }
  };
  return <>
    <p ref={dong} role="status" className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 border-t pt-2 text-[13px]" style={{ borderColor: 'var(--line)' }}>
      <b className="font-semibold text-ok">✓ {x.chu}</b>
      {con && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={() => void bam()}>{busy ? t('Đang lưu…') : t('Hoàn tác')}</button>}
      {!con && onSua && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={onSua}>{t('Sửa')}</button>}
      {loi && <span role="alert" className="text-bad">⚠ {loi}</span>}
    </p>
    {con && x.chonPa && <div className="pb-1.5 pt-2.5"><KhoiChonPa cp={x.chonPa.cp} loai={x.chonPa.loai} o={x.chonPa.o} dat={(o) => void bam(o)} ten={`da-chon-${x.paId}`} khoa={busy} daLuu /></div>}
  </>;
}

/**
 * OV-13b (mockup OV-13 §8): dòng "Đề xuất PA khác" dưới PA gốc — chờ: "Chờ duyệt đổi PA → Tăng cường bài tập · PA gốc vẫn chạy · gửi … · QL hạn …" +
 * Rút (người gửi) / thẻ duyệt tại chỗ (QL); bị từ chối: "QL từ chối đổi PA: “…”" + Đề xuất lại (form ngay dưới).
 */
function DongDoiPa({ iv, data, ngan, onDoi, onViet }: { iv: any; data: CaseDetail; ngan: (d: string | null | undefined) => string; onDoi?: () => void; onViet?: () => void }) {
  const d = iv.doiPa as { trangThai: 'cho' | 'tu_choi'; paMoiId: number; loaiMoi: string; guiLuc: string; hanDuyet: string | null; lyDoTuChoi: string | null; yeuCauId: number; laNguoiGui: boolean;
    /** SOS-TAM-PA: GV giữ PA của mình khác PA quy chế — quá hạn QL chưa trả lời thì chốt theo GV. */ giuPaGv?: boolean; lyDo?: string } | null;
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [lai, setLai] = useState(false);
  const toast = useToast();
  if (!d) return null;
  const tenMoi = dich(INTERVENTION_KIND_LABEL[d.loaiMoi as keyof typeof INTERVENTION_KIND_LABEL] ?? d.loaiMoi);
  const rut = async () => {
    setBusy(true); setLoi(null);
    try { await rutYeuCau(d.yeuCauId, toast, onDoi); } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  if (d.trangThai === 'cho') {
    const the = data.viewer.canApprove && !d.giuPaGv ? (data.interventions ?? []).find((x: any) => x.id === d.paMoiId)?.yeuCau ?? null : null;   // giữ PA GV: thẻ nằm ở chính PA quy chế (`iv.yeuCau`)
    return (
      <div className="flex flex-col gap-1.5">
        <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-300">
          <Nhan tone="muted">{d.giuPaGv ? t('Chờ Head duyệt') : t('Chờ duyệt đổi PA')}</Nhan>
          <span>{d.giuPaGv ? t('Giữ') : '→'} <b className="font-semibold text-slate-100">{tenMoi}</b></span>
          <span className="text-slate-400">· {d.giuPaGv ? '' : `${iv.status === 'started' ? t('PA gốc vẫn chạy') : t('chưa chạy')} · `}{t('gửi {ngay}', { ngay: ngan(d.guiLuc) })}{d.hanDuyet ? ` · ${d.giuPaGv ? t('{ngay} tự duyệt', { ngay: ngan(d.hanDuyet) }) : t('Head hạn {ngay}', { ngay: ngan(d.hanDuyet) })}` : ''}</span>
          {d.laNguoiGui && !the && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" disabled={busy} onClick={() => void rut()}>{busy ? t('Đang lưu…') : t('Rút')}</button>}
          {loi && <span role="alert" className="text-bad">⚠ {loi}</span>}
          {/* GD-3: lý do "Giữ PA của tôi" (mockup v21 K4b) hiện lại tại PA. */}
          {d.giuPaGv && d.lyDo && <span className="basis-full text-slate-400">{t('Lý do')}: “{d.lyDo}”</span>}
        </p>
        {the && <TheYeuCau gon yc={the} onXong={() => onDoi?.()} />}
      </div>
    );
  }
  if (d.giuPaGv) return <p className="m-0 text-[13px] text-slate-300"><VietLaiPa onViet={onViet} />{d.lyDoTuChoi ? ` · “${d.lyDoTuChoi}”` : ''}</p>;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-[13px] text-slate-300">
        <b className="font-semibold text-late">{t('Head từ chối đổi PA')}</b>{d.lyDoTuChoi ? `: “${d.lyDoTuChoi}”` : ''}
        {iv.status === 'started' && iv.ghiDuoc && !lai && <> · <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => setLai(true)}>{t('Đề xuất lại')}</button></>}
      </p>
      {lai && <DeXuatLai iv={iv} studentId={data.student?.id} onHuy={() => setLai(false)} onXong={() => { setLai(false); onDoi?.(); }} />}
    </div>
  );
}

/** "Đề xuất lại" sau khi QL từ chối (PA gốc đang chạy) — cùng form `FormDoiPa`, gửi `POST …/de-xuat-doi-pa`. */
function DeXuatLai({ iv, studentId, onHuy, onXong }: { iv: any; studentId?: number | null; onHuy: () => void; onXong: () => void }) {
  const d = useDoiPa(iv.kind);
  useBaoDangSua(d.daSua);
  const lf = useLoiForm();
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const gui = async () => {
    lf.bam();
    if (d.loi.length) return;
    setBusy(true); setLoi(null);
    try { await api.post(`/interventions/${iv.id}/de-xuat-doi-pa`, d.payload()); invalidate('/cases'); invalidate('/my-work'); invalidate('/yeu-cau'); onXong(); }
    catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <CanLam>
      <FormDoiPa d={d} lf={lf} studentId={studentId} chuNgay={t('ngày Head duyệt')} dangChay />
      {loi && <p role="alert" className="m-0 text-[13px] font-semibold text-bad">⚠ {loi}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={busy} onClick={() => void gui()}>{busy ? t('Đang gửi…') : t('Gửi Head duyệt')}</button>
        <NutChu onClick={onHuy}>{t('Đóng')}</NutChu>
      </div>
    </CanLam>
  );
}

// ==================================================================== lịch sử cập nhật (thu gọn)

type MucKq = { key: string; on: string; kq: any; pa: number | null; ten: string; moTa?: string };
type MucMoc = { key: string; on: string; /** N433: mốc gắn lượt thi — tuần HV thi + tuần gốc khi khác. */ tuanThi: string | null; tuanGoc: string | null; tieuDe: string; dot: string | null; dotHref?: string | null; phai: ReactNode; ghiChu: string | null; /** Mốc do máy chủ giữ (`case_milestones`): nút Dịch. */ mocId?: number };
type MucLichSu = MucKq | MucMoc;
type NhomLichSu = { moc: MucMoc } | { ten: string; moTa?: string; pa: number | null; ds: MucKq[] };

/** N421 ("Gom theo phương án"): giữa hai mốc, lần ghi cùng PA vào một nhóm; mốc chen giữa thì PA đó lặp lại tên sau mốc. */
function gomLichSu(ds: MucLichSu[]): NhomLichSu[] {
  const ra: NhomLichSu[] = [];
  let tu = 0;   // nhóm đầu tiên sau mốc gần nhất
  for (const m of ds) {
    if (!('pa' in m)) { ra.push({ moc: m }); tu = ra.length; continue; }
    const n = ra.slice(tu).find((x) => 'ds' in x && x.pa === m.pa && x.ten === m.ten);
    if (n && 'ds' in n) n.ds.push(m); else ra.push({ ten: m.ten, moTa: m.moTa, pa: m.pa, ds: [m] });
  }
  return ra;
}

/** Dấu mở của dòng: nút thật (bàn phím dùng được), vùng bấm phủ cả dòng (`.lsc-mui::after`). */
const MuiDong = ({ mo, ten, onBam }: { mo: boolean; ten: string; onBam: () => void }) => (
  <button type="button" className="lsc-mui" aria-expanded={mo} aria-label={`${mo ? t('Thu gọn') : t('Xem đủ')} · ${ten}`} onClick={onBam}>
    <svg viewBox="0 0 16 16" aria-hidden><path d="M6 3.5L10.5 8 6 12.5" /></svg></button>
);

/** Mốc của Case, ngang tầng tên PA. Ghi chú quá hai dòng thì gập. */
function DongMoc({ m, homNay, ngan }: { m: MucMoc; homNay: string; ngan: (d: string | null | undefined) => string }) {
  const d = useDichGop(m.mocId ? [{ chu: m.ghiChu, nguon: { bang: 'case_milestones', id: m.mocId, cot: 'note' } }] : []);
  const [mo, setMo] = useState(false);
  /* ponytail: đoán "quá hai dòng" theo số chữ, không đo bề ngang; sai thì chỉ thừa / thiếu dấu mở, chữ ngắn không bao giờ bị gập. */
  const dai = !!m.ghiChu && (m.ghiChu.length > 160 || m.ghiChu.includes('\n'));
  const dot = m.dot && (m.dotHref ? <Link to={m.dotHref} className="link">{m.dot}</Link> : <span>{m.dot}</span>);
  return (
    <li className="lsc-moc" data-mo={mo || undefined}>
      {m.tuanThi ? (
        <span className="lsc-dau"><span><b>{m.tieuDe}</b>{dot && <> {t('ở')} {dot}</>}
          <span className="lsc-ky"> · {tuanLich(m.tuanThi, homNay)}{m.tuanGoc && ` (${t('gốc {tuan}', { tuan: tuanLich(m.tuanGoc, homNay) })})`}</span></span></span>
      ) : (
        <span className="lsc-dau"><b>{m.tieuDe}</b>{dot}
          <span className="lsc-ky" title={ngan(m.on)}>{tuanLich(m.on, homNay)}</span></span>
      )}
      <span className="lsc-phai">{m.phai}</span>
      {dai && <MuiDong mo={mo} ten={m.tieuDe} onBam={() => setMo(!mo)} />}
      {m.ghiChu && <div className="lsc-chu lsc-duoi" data-gap={(dai && !mo) || undefined}><ChuNhe chu={m.mocId ? d.chu(0) : m.ghiChu} /></div>}
      {m.ghiChu && d.co && <div className="lsc-duoi"><NutDichGop d={d} /></div>}
    </li>
  );
}

/** Một lần ghi kết quả PA (N421): kỳ · nhận xét · kết quả; bấm dòng mở đủ. Dùng ở Lịch sử của Case và "Kết quả đã ghi" của PA Tutor. */
function DongKetQua({ f, homNay, ngan, ct, moSan = false, onSua, lamMoi }: { f: any; homNay: string; ngan: (d: string | null | undefined) => string; ct: string | null;
  moSan?: boolean; onSua?: () => void; lamMoi: () => void }) {
  const [mo, setMo] = useState(moSan);
  const toi = useSession().session?.user?.id ?? null;
  const ky = f.cycleDue ? kyGhiKetQua(f.cycleDue, homNay, f.ky) : tuanLich(f.observedOn, homNay);
  const buoi: BuoiTutor[] = f.buoi ?? [];
  const note: string = f.note ?? '';
  /* Máy chủ ghép nhận xét các buổi thành `note` → chữ đã có trong `note` không in lần hai; nhiều buổi thì mở ra đọc theo từng buổi. */
  const trung = (b: BuoiTutor) => !b.nhanXet || note.includes(b.nhanXet.trim());
  const theoBuoi = buoi.length > 1 && buoi.every(trung);
  const dsBuoi = theoBuoi ? buoi : buoi.filter((b) => !trung(b) || coTraLoiTutor(b) || !!b.nhanXetTutor || !!b.hinhThuc || (!!b.tutor && b.tutor !== f.observerName && !note.includes(b.tutor)));
  const tre = f.late ? soNgayGiua(f.cycleDue, f.observedOn) : null;
  const coChu = !!note || buoi.some((b) => b.nhanXet);
  const khac = f.nextStep && f.nextStep !== 'continue' ? NEXT_STEP_LABEL[f.nextStep as keyof typeof NEXT_STEP_LABEL] ?? f.nextStep : null;   // "Tiếp tục": không in
  const dongBuoi = dsBuoi.length > 0 && (
    <ol className="lsc-buoi lsc-duoi" aria-label={t('Các dòng tutor')}>
      {dsBuoi.map((b, i) => <DongBuoiTutor key={i} b={b} i={buoi.indexOf(b)} nhieu={buoi.length > 1} cu={tungBuoi(f)} anChu={!theoBuoi && trung(b)} />)}
    </ol>
  );
  const quyetDinh = (khac || (mo && f.decisionNote)) && <>{khac && <b>{dich(khac)}</b>}{mo && f.decisionNote && <>{khac ? ' · ' : <span className="lsc-mo">{t('Ghi chú')}: </span>}<ChuDich chu={f.decisionNote} nguon={{ bang: 'case_followups', id: f.id, cot: 'decision_note' }} /></>}</>;
  return (
    <li className="lsc-dong" data-mo={mo || undefined}>
      <span className="lsc-ky">{ky}</span>
      <div className="lsc-chu" data-gap={!mo || undefined}>
        {!coChu ? quyetDinh : !mo ? <ChuNhe chu={dichDu(note || buoi.map((b) => b.nhanXet).filter(Boolean).join(' · '))} /> : <><ChuDich chu={note} nguon={{ bang: 'case_followups', id: f.id, cot: 'note' }} anGoc={theoBuoi} />{theoBuoi && dongBuoi}</>}
      </div>
      <span className="lsc-phai">{f.outcome && <span className={`lsc-ket ${LOP_KET[OUTCOME_TONE[f.outcome as keyof typeof OUTCOME_TONE]] ?? 'cd'}`}>{dich(outcomeLabelFor(f.outcome))}</span>}</span>
      <MuiDong mo={mo} ten={ky} onBam={() => setMo(!mo)} />
      {mo && !theoBuoi && dongBuoi}
      {mo && f.noiDungKy && <p className="lsc-duoi whitespace-pre-line"><span className="lsc-mo">{t('Nội dung PA kỳ này')}:</span>{'\n'}<ChuDich chu={f.noiDungKy} nguon={{ bang: 'case_followups', id: f.id, cot: 'noi_dung_ky' }} /></p>}
      {mo && f.remainingIssue && <p className="lsc-duoi"><span className="lsc-mo">{t('Còn tồn / Ghi chú')}:</span> <ChuDich chu={f.remainingIssue} nguon={{ bang: 'case_followups', id: f.id, cot: 'remaining_issue' }} /></p>}
      {mo && f.metrics?.length > 0 && <div className="lsc-duoi"><MetricPills metrics={f.metrics} ct={ct} /></div>}
      {mo && f.bai?.length > 0 && <dl className="lsc-duoi grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-3 gap-y-0.5" aria-label={t('Bài đã làm')}>
        {(f.bai as DongBai[]).map((b, i) => <Fragment key={i}><dt className="lsc-mo break-words">{b.bai || '–'}</dt><dd className="m-0 break-words">{b.kq || '–'}</dd></Fragment>)}</dl>}
      {coChu && quyetDinh && <p className="lsc-duoi">{quyetDinh}</p>}
      {f.theXoa && <p className="lsc-duoi lsc-cho"><b>{t('Chờ Head duyệt xoá')}</b>{mo && <span className="lsc-mo">{t('gửi {ngay}', { ngay: ngayNgan(f.theXoa.taoLuc) })}</span>}
        {f.theXoa.nguoiXinId === toi && <RutLai id={f.theXoa.id} onXong={lamMoi} />}</p>}
      {mo && (
        <div className="lsc-duoi lsc-cuoi">
          <span className="lsc-mo">{[f.soBuoi != null ? abBuoi(f.soBuoi, f.buoiDuKien) : null, f.observerName ? `${t('{ten} ghi', { ten: f.observerName })} ${ngan(f.observedOn)}` : ngan(f.observedOn),
            f.late ? t('ghi trễ{x}', { x: tre && tre > 0 ? t(' {tre} ngày', { tre }) : '' }) : null, f.nguoiDay ? t('Người dạy: {nguoiDay}', { nguoiDay: f.nguoiDay }) : null].filter(Boolean).join(' · ')}</span>
          <span className="lsc-nut">{onSua && <NutChu onClick={onSua}>{t('Sửa')}</NutChu>}{f.interventionId && <NutXoaKetQua f={f} onXong={lamMoi} chiNut />}</span>
          {!f.nextStep && f.suaDuoc && <SuaXemLai f={f} />}
        </div>
      )}
    </li>
  );
}

const MILESTONE_TITLE: Record<string, string> = {
  repeat: t('Chưa đạt tiếp'),
  recurrence: t('Tái phát sau khi đã chốt kết thúc'),
  passed: t('Đã đạt kỳ vọng'),
  closed: t('Chốt kết thúc'),
  extended: t('Chốt đợt này, kéo dài theo dõi'),
  route_changed: t('Sang lộ trình mới'),
  /* PR-SOS (K3-21): Xác nhận Case + ba mốc của thẻ Không cần theo dõi (lý do ở dòng ghi chú). */
  xac_nhan_case: t('Xác nhận Case'),
  xin_khong_theo_doi: t('Xin không theo dõi'),
  ql_duyet_khong_theo_doi: t('Head duyệt không theo dõi'),
  ql_tu_choi_khong_theo_doi: t('Head từ chối không theo dõi'),
  /* PR-LT2a (K3-21): kế hoạch bổ trợ lớp thường — PR-CT2 bỏ bước này, nhãn giữ để đọc lịch sử Case cũ. */
  nop_ke_hoach: t('Nộp kế hoạch bổ trợ'),
  ke_hoach_duyet: t('Head duyệt kế hoạch'),
  ke_hoach_tu_choi: t('Head từ chối kế hoạch'),
  /* PR-LUI-a2: Quản lý mở lại Case đã hoàn thành. */
  reopened: t('Mở lại'),
  /* OV-1c: Overall ≥ kỳ vọng sau khi kỹ năng dời có điểm — Case đã có người làm giữ, GV tự đóng. */
  overall_dat: t('Overall đã đạt'),
  /* OV-13a (C): GVCN / QL kết thúc sớm PA theo quy chế — lý do ở dòng ghi chú. */
  ket_thuc_pa: t('Kết thúc PA'),
};

/** OV-7b: sửa "Xem lại sau hỗ trợ" lần mới nhất TẠI CHỖ — kết quả quan sát + ghi chú; Đóng trả về chữ đã lưu, lỗi thì giữ chữ đang gõ. */
function SuaXemLai({ f }: { f: any }) {
  const toast = useToast();
  const [mo, setMo] = useState(false);
  const [outcome, setOutcome] = useState<string>(f.outcome ?? '');
  const [note, setNote] = useState<string>(f.note ?? '');
  const [busy, setBusy] = useState(false);
  if (!mo) {
    return <button type="button" className="btn btn-sm mt-1 min-h-[44px] sm:min-h-0" aria-label={t('Sửa lần xem lại này')} onClick={() => setMo(true)}>{t('Sửa')}</button>;
  }
  const huy = () => { setOutcome(f.outcome ?? ''); setNote(f.note ?? ''); setMo(false); };
  const luu = async () => {
    setBusy(true);
    try {
      await api.patch(`/followups/${f.id}`, { outcome: outcome || null, note });
      invalidate('/cases'); invalidate('/students');
      toast.push('ok', t('Đã sửa lần xem lại'));
      setMo(false);
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setBusy(false); }
  };
  return (
    <div className="mt-1.5 flex flex-col gap-2">
      <select className="field w-full sm:w-auto" aria-label={t('Kết quả quan sát')} value={outcome} onChange={(e) => setOutcome(e.target.value)}>
        <option value="">{t('Chưa chọn kết quả')}</option>
        {FOLLOWUP_OUTCOMES.map((o) => <option key={o} value={o}>{outcomeLabelFor(o)}</option>)}
      </select>
      <textarea className="field w-full" rows={2} aria-label={t('Ghi chú lần xem lại')} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex gap-2">
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={huy}>{t('Đóng')}</button>
      </div>
    </div>
  );
}

/** Điểm giáo viên ghi ở Kết quả: LUÔN có nhãn "Đánh giá band điểm" (N547) — một con số 6.5 đứng trơ sẽ bị đọc nhầm thành điểm MT. */
function MetricPills({ metrics, ct = null }: {
  ct?: string | null;
  metrics?: DongDiem[] | null;
}) {
  if (!metrics?.length) return null;
  return (
    <span className="mt-1 flex flex-wrap items-center gap-1">
      <span className="lsc-mo">{t('Đánh giá band điểm')}:</span>
      {metrics.map((m) => (
        <Nhan key={`${m.skill}:${m.component ?? ''}`} tone="muted">
          {m.component ?? tenMon(ct, m.skill)} {m.total ? `${m.score}/${m.total}${m.band != null ? ` · Band ${fmtBand(m.band)}` : ''}` : fmtBand(m.score)}
        </Nhan>
      ))}
    </span>
  );
}

/** Đợt 42a: "Giữ Kèm 1-1 với GV · MT4 SOS 3 · {nhận xét kỳ này}" → tiêu đề, nhận xét. */
const tachChonPa = (x: string) => { const m = /^(.+? · MT\d+(?: SOS \d)?) · ([\s\S]+)$/.exec(x); return { tieuDe: m?.[1] ?? x, ghiChu: m?.[2] ?? null }; };
/** Mốc của Case + mọi lần ghi kết quả, MỚI NHẤT LÊN ĐẦU (mục 4.3). */
function buildLichSu(data: CaseDetail): MucLichSu[] {
  const out: MucLichSu[] = [];
  for (const m of data.milestones ?? []) {
    if (m.kind === 'opened') continue;   // ngày mở và người tạo đã ở khối Vấn đề
    const ten = MILESTONE_TITLE[m.kind] ?? m.kind;
    const dot = m.attemptNo ? (m.dot ?? `MT${m.attemptNo}`) : null;
    out.push({
      key: `m${m.id}`, on: m.occurredOn, tuanThi: m.tuanThi, tuanGoc: m.tuanGoc, dot, dotHref: m.href ?? null,
      tieuDe: (m.kind === 'reopened' || m.kind === 'ket_thuc_pa') && m.actorName ? `${ten} · ${m.actorName}` : ten,
      phai: (
        <>
          {m.sosLevel ? <ChipSos muc={m.sosLevel} dot={dot} /> : null}
          {m.band !== null && m.band !== undefined && (
            <span className={`lsc-ket ${m.expectation === null || m.band === m.expectation ? 'cd' : m.band < m.expectation ? 'ko' : 'tb'}`}>
              {fmtBand(m.band)}{m.expectation !== null ? t(' · kỳ vọng {fmtBand}', { fmtBand: fmtBand(m.expectation) }) : ''}
            </span>
          )}
        </>
      ),
      ghiChu: m.note && m.note !== ten ? m.note : null, mocId: m.id,
    });
  }
  /* N331: chọn PA ở MT mới (Thay / Chạy thêm / Giữ) — một dòng dễ đọc. */
  for (const h of data.history ?? []) {
    if (h.field === 'chon_pa' && h.newValue) out.push({ key: `h${h.id}`, on: ngayTheoGioVN(h.createdAt) ?? h.createdAt, tuanThi: null, tuanGoc: null, dot: null, ...tachChonPa(h.newValue), phai: null });
  }
  /* N636: các lần xin xoá Case, kèm lý do. */
  for (const x of data.xinXoa ?? []) out.push({ key: `x${x.id}`, on: ngayTheoGioVN(x.taoLuc) ?? x.taoLuc, tuanThi: null, tuanGoc: null, dot: null, tieuDe: [t('Xin xoá Case'), x.nguoiXin].filter(Boolean).join(' · '), ghiChu: x.lyDo,
    phai: <span className="lsc-ket cd">{x.trangThai === 'cho' ? t('Chờ duyệt') : dich(nhanThe(x).chu)}</span> });
  /* 43b: kỳ đang dở lúc đổi người. Nhiều PA cùng hạn một dòng. */
  for (const k of new Map((data.kyChuyen ?? []).map((x) => [`${x.ngay}|${x.han}|${x.no}`, x])).values()) {
    out.push({ key: `k${k.ngay}${k.han}`, on: k.ngay, tuanThi: null, tuanGoc: null, dot: null, tieuDe: t('Kỳ đến {ngay}', { ngay: ngay(k.han) }), ghiChu: null,
      phai: <span className={`lsc-ket ${k.no ? 'ko' : 'cd'}`}>{k.no ? `${CHU_VIEC.chuaXong} · ${k.ten}` : chuViDoi(k.vi)}</span> });
  }
  for (const f of data.followups ?? []) {
    const iv = f.interventionId ? (data.interventions ?? []).find((x: any) => x.id === f.interventionId) : null;
    const ten = iv ? tenKhac(iv) ?? dich(INTERVENTION_KIND_LABEL[iv.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? iv.kind)
      : f.interventionId ? t('Kết quả PA') : f.metrics?.length ? t('Đánh giá band điểm') : t('Theo dõi chung');
    const moTa = iv ? dichDu(moTaPa(iv)) : '';
    out.push({ key: `f${f.id}`, on: f.observedOn, kq: f, pa: f.interventionId ?? null, ten, moTa: moTa && moTa !== ten ? moTa : undefined });
  }
  out.sort((a, b) => (b.on ?? '').localeCompare(a.on ?? '') || b.key.localeCompare(a.key));
  return out;
}

export { skillLabel };

/** N126 ㉑: khoá nhỏ cạnh chặng chưa tới lượt (tên đọc nằm ở chữ bên cạnh). */
function IconKhoa() {
  return <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></svg>;
}
