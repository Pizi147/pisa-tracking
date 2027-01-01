import { MuiChev } from '../../ui/HangNhom.tsx';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, Navigate } from 'react-router-dom';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { lamMoiSuaHoSo } from '../../lib/lamMoiSauLuu.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { boChuRoi } from '../../ui/khungPanelChung.ts';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { thongTinEmCua } from './thongTinEm.ts';
import {
  NHAN_VIEC_QUAN_LY, mucQuanLyHocVien, coTheTamDungKetThuc, type LopHocQuyen, type ViecQuanLy, dsLoi, docEmail,
  tuanLich, GIAI_THICH_KCK, chuTargetKck, tachKck, roundToHalf, bandWriting, type NguoiChon, duongLoTrinhLop,
  khoaDauVao, HIEN_PH, LIEN_HE_TOI_DA, NHAN_LIEN_HE, QUAN_HE_GOI_Y, TRUONG_LIEN_HE, docSoDienThoai, type LienHe, docTargetKyThi, type KyThi, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, quyCheBoSungHoSo, duongHoSoHocVien,
} from '@shared/domain/index.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { useHoiDoiMt, type MtSeDoi } from '../../ui/HopDoiMt.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { HopTamDungKetThuc, KhoiKhiLuu } from './HopTamDungKetThuc.tsx';
import { NutMon } from '../../ui/NutMon.tsx';
import { QuayLaiTuMenu } from './QuayLaiHoc.tsx';
import { XoaHocVienPanel } from './XoaHocVienPanel.tsx';
import { LichSuThayDoi } from '../../ui/LichSuThayDoi.tsx';
import { DeXuatSuaPanel } from '../duyet/DeXuatSuaPanel.tsx';
import { laBand, StudentPlanPanel } from './StudentPlanPanel.tsx';
import { ErrorState, NutChon, OKck, Skeleton, TargetText } from '../../ui/ui.tsx';
import { ChonNguoi, type NguoiTrongDs } from '../../ui/PeoplePicker.tsx';
import { dich as dichChu, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';
import { CotDsHv } from '../../ui/CotDsHv.tsx';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const ChuyenLopPanel = lazyHop(() => import('./ChuyenLopPanel.tsx').then((x) => x.ChuyenLopPanel));
const PanelSauThi = lazyHop(() => import('../congViec/PanelSauThi.tsx').then((x) => x.PanelSauThi));

/**
 * QUẢN LÝ HỌC VIÊN Ở HỒ SƠ (PR-UX3, Q10) — dấu ⋮ mở MENU THẢ (`MenuDong`) chứ không còn ngăn "Quản lý học viên" với danh sách việc rồi
 * `← Chọn việc khác`. Mỗi mục mở THẲNG panel của việc đó, một `KhungPanel` một lúc. `Lộ trình` (Fast Track) mở `StudentPlanPanel` như cũ
 * (nơi gọi lo). Nơi gọi: `mucQuanLyHocVien(...)` quyết mục nào hiện; `StudentManagePanel` vẽ đúng panel cho `viec`.
 *
 * PR-LT (mockup 12-C, §3.9.2, Q2, Q15, Q22) — thứ tự đúng: Thông tin học viên · Lộ trình tiếp theo (lớp thường) · Lộ trình (FT) · Chuyển lớp ·
 * Kết luận lộ trình (CHỈ FT, Q15) · nhóm trạng thái (Tạm dừng/Quay lại/Kết thúc học) · Lưu trữ/Bỏ lưu trữ (chỉ QL, chỉ em đã kết thúc học).
 */
export { mucQuanLyHocVien, type LopHocQuyen, type ViecQuanLy };
const NHAN_VIEC = NHAN_VIEC_QUAN_LY;

export function StudentManagePanel({ viec, onClose, student, lop, cycle, onDone, soViPhamMo = 0, quyen, lopHoc, onDeXuatSua, onDoiViec, tiep }: {
  /** Việc đang mở; `null` = không mở gì. `lo-trinh` do nơi gọi mở (StudentPlanPanel), không qua đây. */
  viec: ViecQuanLy | null; onClose: () => void;
  student: ThongTinEm;
  /** Mã lớp hiện ở đầu ngăn. */
  lop?: string | null;
  cycle: any | null;
  /** `hep` = chỉ đổi ô thông tin và đã tự làm mới đúng đường (`lamMoiSuaHoSo`) — nơi gọi khỏi tải lại trang. */
  onDone: (hep?: boolean) => void;
  /** PR-UXF-b (O2): số vi phạm Ý thức còn mở — lấy từ dữ liệu hồ sơ đã nạp (một nguồn với ô Ý thức), không gọi thêm. */
  soViPhamMo?: number;
  /** Quyền người xem (từ `viewer` của hồ sơ) — Sửa thông tin khoá / mở từng ô theo đó; máy chủ kiểm lại. */
  quyen: QuyenSua;
  /** P7: quyền theo lớp — hộp Tạm dừng / Kết thúc học: ô "Có thể quay lại học" bật được khi em đang học (`coTheTamDungKetThuc`). */
  lopHoc?: { quyen: LopHocQuyen } | null;
  onDeXuatSua?: () => void;
  /** P7: hộp bị chặn vì quyết định chuyển lớp chờ → "Chuyển lớp…" mở đúng việc đó (nơi gọi đổi việc). */
  onDoiViec?: (v: ViecQuanLy) => void;
  /** Bổ sung hồ sơ thiếu: đi qua nhiều em (chỉ việc `info`). */
  tiep?: TiepEm;
}) {
  if (!viec || viec === 'lo-trinh') return null;
  const xong = (hep?: boolean) => { onDone(hep === true); onClose(); };
  const chung = { studentId: student.id, studentName: student.name, lop, onClose, onDone: xong };
  switch (viec) {
    /* OV-3b: mở hộp Lộ trình của em ở hồ sơ lớp › Lộ trình tiếp theo (một chỗ làm). */
    case 'lo-trinh-tiep': return student.classId ? <Navigate to={duongLoTrinhLop(student.classId, student.id)} /> : null;
    case 'chuyen-lop': return <ChuyenLopPanel open cheDo="lenh" {...chung} />;
    case 'de-xuat-chuyen-lop': return <ChuyenLopPanel open cheDo="de-xuat" {...chung} />;
    case 'tam-dung-ket-thuc': return (
      <HopTamDungKetThuc em={[{ id: student.id, ten: student.name }]} lop={lop} tamDungDuoc={coTheTamDungKetThuc(lopHoc?.quyen, student.status).tamDung}
        chiTamDung={student.status === 'finished'}
        onClose={onClose} onDone={onDone} onChuyenLop={lopHoc?.quyen.chuyenLop && onDoiViec ? () => onDoiViec('chuyen-lop') : undefined}
        dongTamDung={soViPhamMo > 0 ? [t('{n} vi phạm Ý thức đang chờ xử lý — Tạm dừng thì dừng hẳn, Quay lại học không mở lại', { n: soViPhamMo })] : []} />
    );
    /* P7: Quay lại học — máy chủ chọn hướng (lớp cũ · chọn lớp · Lộ trình mới · Học lại), cùng đường nút ở Lưu trữ. */
    case 'quay-lai': return <QuayLaiTuMenu em={{ id: student.id, ten: student.name, lop }} onClose={onClose} onDone={onDone} />;
    case 'outcome': return cycle && <PanelSauThi cycleId={cycle.id} em={{ id: student.id, ten: student.name }} lop={chung.lop ?? null} onDong={chung.onClose} onDaLam={onDone} onTiep={null} />;
    case 'info': return <ThongTinPanel {...chung} student={student} cycle={cycle} quyen={quyen} onDeXuatSua={onDeXuatSua} tiep={tiep} />;
    case 'lich-su-sua': return <LichSuThayDoi loai="hv" id={student.id} dong2={[student.name, lop]} onClose={onClose} />;
    case 'xoa-hoc-vien': return <XoaHocVienPanel studentId={student.id} studentName={student.name} lop={lop} onClose={onClose} />;
    case 'de-xuat-sua': return (
      <DeXuatSuaPanel studentId={student.id} studentName={student.name} lop={lop} onClose={onClose} boLoTrinh={!!cycle?.coTheDoiLoTrinh}
        hienTai={{ target: cycle?.target ?? null, khongCamKet: !!cycle?.khongCamKet, route: cycle?.route ?? null, tenLoTrinh: cycle?.label, kyThi: cycle?.kyThi ?? null }} />
    );
    default: return null;
  }
}

/**
 * BỔ SUNG HỒ SƠ THIẾU (06/11): đang đi qua nhiều em ở Công việc — đầu panel ghi "em {stt}/{tong}", Lưu = "Lưu · em tiếp ›" khi còn em,
 * "Bỏ qua ›" sang em kế không lưu, con trỏ vào ô còn thiếu đầu tiên.
 */
export type TiepEm = { stt: number; tong: number; conLai: boolean; boQua: () => void;
  /** CV-5c (mockup v30 d26, PTA duyệt): Bổ sung hồ sơ — HV bên trái (`dsHv`), bên phải CHỈ ô còn thiếu, ô khác gập trong "Thông tin khác". Không truyền = form Sửa thông tin y như cũ. */
  chiThieu?: { tieuDe: string; ngCanh?: ReactNode; dsHv: ReactNode } };

/** Dữ liệu em cho Sửa thông tin — đúng các trường hồ sơ (`/students/:id`) trả. */
export type ThongTinEm = {
  id: number; name: string; classId: number | null;
  dob?: string | null; email?: string | null; consultantName?: string | null; note?: string | null; status?: string;
  tvv?: { id: number; ten: string } | null; tvvChon?: NguoiTrongDs[] | null;
  /** OV-10b: liên hệ (SĐT em, phụ huynh). */
  lienHe?: LienHe | null;
  /** OV-11d (HV-1): đề xuất sửa Target đang chờ Quản lý duyệt (`cuaToi`: người xem đã gửi — Sửa đề xuất). */
  deXuatTarget?: { id: number; moi: string; lyDo: string; cuaToi: boolean } | null;
};
/**
 * `canEdit` = `student.edit` (QL, GVCN) · `coTheSuaThongTin` = thêm Admin / TVV / CX · `doiTarget` = Target sửa thẳng (máy chủ `duocDoiTarget`: QL, TVV, CX, N499 ① Admin) ·
 * `ghiChu` = N412 TVV / Lead TVV của HV: thấy và sửa Ghi chú.
 */
export type QuyenSua = { canEdit: boolean; coTheSuaThongTin?: boolean; doiTarget?: boolean; coTheDeXuatSua?: boolean; ghiChu?: boolean;
  /** QUYEN-CN: ô tích KCK — máy chủ tính theo vai ở chi nhánh em (`duocDoiKck`). */
  doiKck?: boolean;
  /** OV-10b: ô Liên hệ — QL, Quản trị, TVV, CX, Admin; GV không thấy (chủ SP 13/10). */
  nhapLienHe?: boolean;
  /** [XM-C1] ô Tuần bắt đầu — máy chủ `duocDoiMon`: QL, Quản trị, GVCN, TVV, Admin chi nhánh em. */
  doiTuanBatDau?: boolean;
  /** N287: người được giao Bổ sung hồ sơ mà không sửa được HV — CHỈ các ô này (máy chủ `hoSoChiThieu`); rỗng = chỉ xem. */
  chiO?: string[] };

/**
 * SỬA THÔNG TIN MỘT EM TỪ DÒNG BẢNG (PR-OV2b — ⋯ dòng ở hồ sơ lớp / Học viên & Lớp): nạp hồ sơ em rồi mở đúng panel của ⋯ hồ sơ HV.
 * OV-10b: `viec` — ⋯ dòng của TVV / CX mở cả Tạm dừng / Thôi học · Quay lại học · Kết quả thi thật (cùng panel, cùng quyền của hồ sơ).
 */
export function SuaThongTinMotEm({ viec = 'info', studentId, studentName, lop, onClose, onDone, tiep }: {
  viec?: ViecQuanLy; studentId: number; studentName: string; lop?: string | null; onClose: () => void; onDone: (hep?: boolean) => void; tiep?: TiepEm;
}) {
  const { data, error, reload } = useApi<any>(`/students/${studentId}${tiep?.chiThieu ? '?boSung=1' : ''}`, [studentId]);
  const [deXuat, setDeXuat] = useState(false);
  const [sangInfo, setSangInfo] = useState(false);
  if (error) return <KhungPanel hd="sua-thong-tin" tieuDe={NHAN_VIEC[viec]} hocVien={studentName} lop={lop} onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!data) return <KhungPanel hd="sua-thong-tin" tieuDe={NHAN_VIEC[viec]} hocVien={studentName} lop={lop} onDong={onClose}><Skeleton rows={6} /></KhungPanel>;
  /* F14: "Lịch MT" từ ⋯ dòng HV — cùng panel ⋯ hồ sơ HV (`StudentPlanPanel`); "Sửa thông tin" trong panel đổi sang việc info tại chỗ. */
  if (viec === 'lo-trinh' && !sangInfo && data.cycle) {
    return <StudentPlanPanel cycleId={data.cycle.id} studentName={data.fullName ?? studentName} ratio={!!data.cycle.ratio} onClose={onClose} onDone={onDone}
      onSuaThongTin={data.viewer?.canEdit ? () => setSangInfo(true) : undefined} />;
  }
  return (
    <StudentManagePanel viec={deXuat ? 'de-xuat-sua' : sangInfo ? 'info' : viec} onClose={onClose} lop={lop} cycle={data.cycle} onDone={onDone}
      student={thongTinEmCua(data)} quyen={data.viewer} lopHoc={data.lopHoc ?? null} soViPhamMo={data.dauHoSo?.soViPhamMo ?? 0}
      onDeXuatSua={() => setDeXuat(true)} tiep={tiep} />
  );
}

// ==================================================================== các panel

type ChungViec = { studentId: number; studentName: string; lop?: string | null; onClose: () => void; onDone: (hep?: boolean) => void };

/**
 * SỬA THÔNG TIN (PR-OV2b, mockup overhaul-2 §6): Họ tên · Ngày sinh * · Email · TVV (chọn người) · Dự kiến thi · Target · Điểm đầu vào (FT);
 * QL / GVCN thêm Tuần bắt đầu + Ghi chú. Admin (`student.edit_info`): Target chỉ đọc, không Tuần bắt đầu / Ghi chú. OV-8b TVV / CX: thêm Ghi chú + Target;
 * [XM-C1] TVV chi nhánh em thêm Tuần bắt đầu; CX (N52), Admin (N499 ①) cũng vậy.
 * Target: `cycle.edit` / `student.edit_more` sửa thẳng, lý do không bắt buộc (`target-revision`, N586); GVCN cùng ô → Đề xuất sửa gửi QL duyệt (`de-xuat-sua`).
 * Lưu một lần, ba phần theo thứ tự (hồ sơ + TVV + điểm đầu vào · lộ trình · Target): phần lỗi báo đúng phần, phần đã lưu nói rõ, panel còn mở.
 */
function ThongTinPanel({ studentName, lop, onClose, onDone, student: hvNay, cycle: cyNay, quyen, onDeXuatSua, tiep }: ChungViec & {
  student: ThongTinEm; cycle: any | null; quyen: QuyenSua; onDeXuatSua?: () => void; tiep?: TiepEm;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  /* Đợt 61 ý 84: "ô đã đổi" so với bản LÚC MỞ. Hồ sơ tải lại phía sau (người khác vừa sửa) không đổi bản này; phần nào lưu xong thì ghi vào bản này. */
  const [student, setGocHv] = useState(hvNay);
  const [cycle, setGocLt] = useState<any | null>(cyNay);
  /* Giá trị người khác vừa sửa, máy chủ báo ở lần Lưu trước: Lưu lần nữa thì so với giá trị này (thay có chủ ý, như Chi nhánh). */
  const vuaBao = useRef<Record<string, unknown>>({});
  const lucMo = (o: Record<string, unknown>) => ({ cu: { ...o, ...Object.fromEntries(Object.entries(vuaBao.current).filter(([k]) => k in o)) } });
  /* RKC (chủ SP 07/11, mở Q-B1 — thay SUA-LUU-TRU): em đã lưu trữ sửa được mọi ô như em đang học (lộ trình, Target, điểm đầu vào…), có lịch sử. */
  const quanLy = quyen.canEdit;                        // QL, GVCN
  const chiO = quyen.chiO ?? null;
  const doiTuan = !!quyen.doiTuanBatDau || !!chiO?.includes('tuan');               // Tuần bắt đầu: QL, Quản trị, GVCN · [XM-C1] TVV, Admin chi nhánh em (máy chủ `duocDoiMon`)
  const ghiChu = !!quyen.ghiChu;                       // N412 a6: vai không thấy Ghi chú thì không có ô và không gửi `note` (gửi là xoá mất)
  const targetThang = !!quyen.doiTarget || !!chiO?.includes('target');   // QL / Quản trị · OV-8b: TVV / CX · N499 ①: Admin
  const targetDeXuat = quanLy && !targetThang;                    // GVCN
  /* OV-11e → OV-11d (Q8 chủ SP chốt): ô tích KCK chỉ QL / Quản trị / TVV; GVCN, CX, Admin chỉ đọc (máy chủ `reviseTarget` + đề xuất cũng chặn). */
  const oKck = !!quyen.doiKck;   // QUYEN-CN: theo chi nhánh em (trước: mọi vai của tài khoản)
  /* OV-11d (HV-1): đề xuất Target đang chờ duyệt — GVCN không gửi trùng; người gửi Sửa đề xuất ngay tại đây (thay nội dung panel). */
  const dx = hvNay.deXuatTarget ?? null;
  const [suaDx, setSuaDx] = useState(false);
  const [fullName, setFullName] = useState(student.name);
  const [dob, setDob] = useState(student.dob ?? '');
  const [email, setEmail] = useState(student.email ?? '');
  const tvvCu: NguoiChon | null = student.tvv ? { kieu: 'tai_khoan', id: student.tvv.id, ten: student.tvv.ten } : null;
  const [tvv, setTvv] = useState<NguoiChon | null>(tvvCu);
  const [note, setNote] = useState(student.note ?? '');
  /* OV-10b: liên hệ — không bắt buộc, trống = xoá; chỉ gửi ô đã đổi. */
  const nhapLienHe = !!quyen.nhapLienHe;
  const lhCu = Object.fromEntries(TRUONG_LIEN_HE.map((k) => [k, student.lienHe?.[k] ?? ''])) as Record<keyof LienHe, string>;
  const [lh, setLh] = useState(lhCu);
  const lhDoi = TRUONG_LIEN_HE.filter((k) => lh[k].trim() !== lhCu[k]);
  const tuanCu: string = cycle?.startWeek?.week_start ?? '';
  const [tuan, setTuan] = useState(tuanCu);
  const thiCu: string = cycle?.examDate ?? cycle?.examMonth ?? '';
  const [thi, setThi] = useState(thiCu);
  /* N239: Số lượng MT — FT: trống = mặc định lộ trình; 0 (nhập HV để trống) hiện trống, là ô "Thiếu". Lớp thường (Đợt 36a): giữ số tới khi lên FT. */
  const coSoMt = !!cycle && (cycle.ratio || (!!cycle.route && cycle.route !== ROUTE_KHAC));   // N329: "Khác" không có lịch MT
  const soMtCu: string = cycle?.soMt ? String(cycle.soMt) : '';
  const [soMt, setSoMt] = useState(soMtCu);
  const doiSoMt = coSoMt && soMt.trim() !== soMtCu;
  /* Target: '' = chưa có, còn lại là band; OV-9: dấu KCK riêng (ô tích), Target giữ. */
  const targetCu: string = cycle?.target != null ? fmtBand(cycle.target) : '';
  const kckCu = !!cycle?.khongCamKet;
  /* P13 KET-PET: Target theo điểm Cambridge (số nguyên trong thang, không KCK) — cùng luật máy chủ `docTargetKyThi`. */
  const kt: KyThi | null = cycle?.kyThi ?? null;
  const [target, setTarget] = useState(targetCu);
  const [kck, setKck] = useState(kckCu);
  const [lyDo, setLyDo] = useState('');
  /* N195 (chủ SP 10/12, thay N144): mọi lớp L · R · W1 · W2 · W · S · Grammar; FT thêm Overall (đủ L R W S thì tự tính). Có W1 + W2 thì W tự tính;
   * không thì gõ W gộp (phiếu IELTS) — máy chủ `wDauVao`. Grammar là chữ, ghi riêng (`dauVaoGrammar`), không gỡ MT liên kết. */
  const coDauVao = !!cycle;
  const thuong = !!cycle?.ratio;
  /* N539 ㉓: chỗ hiện lấy MT0; ô sửa vẫn là số nhập tay đang lưu (`nhap`). */
  const mt0Dv = cycle?.baseline?.dauVao?.mt0 ? cycle.baseline.dauVao : null;
  const bl = cycle?.baseline ? { ...cycle.baseline, ...cycle.baseline.nhap, nhap: undefined } : null;
  const wGop = bl?.bands?.writing1 == null && bl?.bands?.writing2 == null ? bl?.bands?.writing ?? null : null;
  const dvCu = { l: s5(bl?.bands?.listening), r: s5(bl?.bands?.reading), w1: s5(bl?.bands?.writing1), w2: s5(bl?.bands?.writing2), w: s5(wGop), s: s5(bl?.bands?.speaking), o: s5(bl?.score) };
  const gCu = bl?.grammar ?? '';
  const [dv, setDv] = useState(dvCu);
  const [grammar, setGrammar] = useState(gCu);
  const doiGrammar = coDauVao && grammar.trim() !== gCu;
  const coW12 = laBand(dv.w1) && laBand(dv.w2);
  /* Cùng hàm `bandWriting` với máy chủ (W1 + W2 × 2) / 3, làm tròn xuống 0.5 (N169) — chỉ để xem trước. */
  const w = coW12 ? bandWriting(Number(dv.w1), Number(dv.w2)) : laBand(dv.w) ? Number(dv.w) : null;
  const kn = [dv.l, dv.r, dv.w1, dv.w2, ...(coW12 ? [] : [dv.w]), dv.s];
  const duKn = !thuong && [dv.l, dv.r, dv.s].every((x) => laBand(x)) && w !== null;
  const overall = duKn ? fmtBand(roundToHalf((Number(dv.l) + Number(dv.r) + w! + Number(dv.s)) / 4)) : dv.o;
  const doiDauVao = coDauVao && JSON.stringify(dv) !== JSON.stringify(dvCu);
  const doiTarget = !!cycle && (targetThang || targetDeXuat) && (target !== targetCu || kck !== kckCu);
  /* P8 (N13, mockup k4): môn đăng ký của lộ trình FT — QL / GVCN; tóm tắt "Khi lưu" do máy chủ tính (cùng hàm lúc lưu). */
  const coMon = !!cycle?.coTheDoiMon;   // máy chủ: QL, Quản trị, GVCN, TVV, Admin — lộ trình đang chạy (FT; N155: cả lớp thường)
  const monCu: string[] | null = cycle?.monDangKy ?? null;
  const [mon, setMon] = useState<string[] | null>(monCu);
  const doiMon = coMon && JSON.stringify(mon) !== JSON.stringify(monCu);
  const [monTom, setMonTom] = useState<{ dong: string[] } | null>(null);
  /* LO-TRINH-THEO-HV (chủ SP 11/11): lộ trình theo EM — LT1 · LT2 · RF đổi tại đây (QL, Quản trị, GVCN, TVV, Admin — máy chủ `duocDoiLoTrinh`); lưu CUỐI (sau Target, môn). */
  const coLt = !!cycle?.coTheDoiLoTrinh && !!cycle?.route;
  const [lt, setLt] = useState<string>(cycle?.route ?? '');
  const doiLt = coLt && lt !== cycle.route;
  useEffect(() => {
    setMonTom(null);
    if (!doiMon || mon?.length === 0) return;
    let con = true;
    const h = setTimeout(() => {
      api.post<{ dong: string[] }>(`/cycles/${cycle.id}/mon-dang-ky`, { monDangKy: mon, xemTruoc: true })
        .then((x) => { if (con) setMonTom(x); }).catch(() => { /* lỗi thật báo khi lưu */ });
    }, 300);
    return () => { con = false; clearTimeout(h); };
  }, [doiMon, JSON.stringify(mon)]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lf = useLoiForm();
  /* Bổ sung hồ sơ thiếu: con trỏ vào ô còn thiếu đầu tiên (thứ tự `missingForStudent`: ngày sinh · email · tuần bắt đầu · Target). */
  useEffect(() => {
    if (!tiep) return;
    const khoa = !student.dob ? 'ngay-sinh' : !student.email?.trim() ? 'email' : doiTuan && cycle && !tuanCu ? 'tuan' : cycle && !cycle.ratio && !targetCu && !kckCu ? 'target' : coSoMt && cycle.soMt === 0 ? 'so-mt' : null;   // N128 L11: tích KCK = đủ (như máy chủ `missingForStudent`)
    if (khoa) document.getElementById(lf.oId(khoa))?.focus();
  }, [student.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ct = tiep?.chiThieu ?? null;
  /* Ô thiếu chốt lúc mở (cùng luật con trỏ ở trên / `missingForStudent`) — gõ xong ô không nhảy sang mục gập. */
  /* VH3 (#8): máy chủ đòi Tuần / Target theo lộ trình ĐANG CHẠY; hồ sơ có thể chỉ có lộ trình cũ đã đóng (hoặc không có) → web không thấy ô thiếu nào — thì chỉ đường Lộ trình mới. */
  const [thieuLucMo] = useState<string[]>(() => !ct ? [] : ((o: string[]) => (!cycle || !o.length ? [...o, 'lo-trinh'] : o))(
    [!student.dob && 'ngay-sinh', !student.email?.trim() && 'email', cycle && !tuanCu && 'tuan', cycle && !cycle.ratio && !targetCu && !kckCu && 'target', coSoMt && cycle.soMt === 0 && 'so-mt'].filter((x): x is string => !!x)));
  const [busy, setBusy] = useState(false);
  /* Lỗi máy chủ gắn đúng ô (câu lỗi mở đầu bằng tên ô); gõ lại thì bỏ. */
  const [loiMay, setLoiMay] = useState<{ khoa: string; nhan: string; lyDo: string; /** Người khác vừa sửa: báo tại ô, không chặn Lưu lần nữa. */ xungDot?: boolean } | null>(null);
  const sua = <T,>(f: (v: T) => void) => (v: T) => { setLoiMay(null); f(v); };

  /* OV-11d (Q3 chủ SP, HL-11): ngày sinh và email không bắt buộc — gõ thì kiểm dạng (ONgay / máy chủ), xoá trống = bỏ; em thiếu nằm ở "Thiếu thông tin". */
  const loi = dsLoi([{ khoa: 'ho-ten', nhan: t('Họ tên'), toiThieu: 1 }], { 'ho-ten': fullName });
  const loiEmail = docEmail(email).loi;   // PR-OV2c / OV-13f: trống vẫn lưu (việc Thiếu email), có gõ thì đúng dạng; trùng em khác → máy chủ báo
  if (loiEmail) loi.push({ khoa: 'email', nhan: 'Email', lyDo: dichChu(loiEmail) });
  for (const k of HIEN_PH ? ['phone', 'parentPhone'] as const : ['phone'] as const) {   // L42: ô PH tạm ẩn → không kiểm
    const e = nhapLienHe ? docSoDienThoai(lh[k]).loi : null;
    if (e) loi.push({ khoa: k, nhan: dichChu(NHAN_LIEN_HE[k]), lyDo: dichChu(`${e[0].toUpperCase()}${e.slice(1)}`) });
  }
  /* Chỉ báo khi xoá tuần đang có — lộ trình chưa có tuần bắt đầu vẫn lưu được các ô khác. */
  if (doiTuan && cycle && !tuan && tuanCu) loi.push({ khoa: 'tuan', nhan: t('Tuần bắt đầu LT'), lyDo: t('Chưa chọn') });
  if (doiTarget && kt) { const d = docTargetKyThi(kt, target); if ('loi' in d) loi.push({ khoa: 'target', nhan: 'Target', lyDo: t('Số nguyên {min}–{max}', { min: kt.min, max: kt.max }) }); }
  else if (doiTarget && (target !== '' || !kck) && !laBand(target)) loi.push({ khoa: 'target', nhan: 'Target', lyDo: target ? t('Band từ 0 đến 9, bước 0.5') : t('Chưa điền — hoặc tích KCK') });
  /* N586: đổi thẳng thì lý do không bắt buộc; GVCN gửi đề xuất vẫn ghi lý do cho Head đọc. */
  if (doiTarget && targetDeXuat) loi.push(...dsLoi([{ khoa: 'ly-do-target', nhan: t('Lý do đổi Target'), toiThieu: 1 }], { 'ly-do-target': lyDo }));
  if (doiDauVao) {
    if (kn.some((x) => x !== '' && !laBand(x))) loi.push({ khoa: 'dau-vao', nhan: t('Điểm đầu vào'), lyDo: t('Band 0–9, bước 0.5') });
    else if (!thuong && !duKn && dv.o !== '' && !laBand(dv.o)) loi.push({ khoa: 'dau-vao', nhan: t('Điểm đầu vào'), lyDo: t('Overall: band 0–9, bước 0.5') });
  }
  if (doiSoMt && soMt.trim() && !/^(?:[1-9]|1\d|20)$/.test(soMt.trim())) loi.push({ khoa: 'so-mt', nhan: t('Số lượng MT'), lyDo: t('Số nguyên 1–20') });
  if (doiMon && mon?.length === 0) loi.push({ khoa: 'mon', nhan: t('Môn học'), lyDo: t('Chọn ít nhất một môn.') });
  if (loiMay) loi.push(loiMay);
  /* N351: tuần đổi mà có MT dời theo → hỏi trước mọi lần gửi. Đang trống mà điền lần đầu thì không hỏi. */
  const { hoi, cauGiu, hop } = useHoiDoiMt();
  const doiTuanBd = !!(doiTuan && cycle && tuan !== tuanCu);
  const hoiDoiMt = () => (!doiTuanBd || !tuanCu ? Promise.resolve(false) : hoi(async () => {
    setBusy(true);
    try { return await api.get<MtSeDoi[]>(`/cycles/${cycle.id}/mt-se-doi?startWeek=${encodeURIComponent(tuan)}`); }
    catch (e: any) {
      const o = oCuaLoi(String(e.message ?? ''));
      if (o) setLoiMay({ ...o, lyDo: String(e.message).replace(/^[^:]+:\s*/, '') });
      throw new Error(t('Chưa lưu: {loi}', { loi: e.message }));
    } finally { setBusy(false); }
  }));

  /**
   * Đợt 52 (K5): một lần lưu = một nút Hoàn tác. `lui` = các phần đã lưu, theo thứ tự lưu; trả NGƯỢC thứ tự vì máy chủ so cả dòng lộ trình với lúc vừa lưu
   * (người khác sửa sau đó → 409, phần ấy giữ nguyên và báo tên). `khongLui` = phần đã lưu mà Hoàn tác không trả.
   */
  const baoXong = (cau: (string | null)[], lui: { ten: string; tra: () => Promise<unknown> }[], khongLui: string[], lamMoi: () => void) => {
    const chu = [...cau, lui.length && khongLui.length ? t('Hoàn tác không gồm {ds}', { ds: khongLui.join(', ') }) : null].filter(Boolean).join(' · ');
    if (!lui.length) { toast.push('ok', chu); return; }
    toast.hoanTac(chu, () => void (async () => {
      const hong: { ten: string; loi: string }[] = [];
      for (const x of [...lui].reverse()) try { await x.tra(); } catch (e: any) { hong.push({ ten: x.ten, loi: e?.message ?? t('Không lưu được') }); }
      lamMoi();
      if (hong.length) toast.push('error', t('Chưa hoàn tác {ds}: {loi}', { ds: hong.map((x) => x.ten).join(', '), loi: hong[0].loi }));
      else toast.push('ok', t('Đã hoàn tác'));
    })(), { key: `sua-hv:${student.id}` });
  };

  /** N287: người được giao — chỉ gửi ô được điền (máy chủ từ chối cả lần lưu nếu có ô khác). */
  const luuChiO = async (doiMt: boolean) => {
    const hs = { ...(dob !== (student.dob ?? '') ? { dob } : {}), ...(email.trim() !== (student.email ?? '') ? { email: email.trim() } : {}) };
    const lt = { ...(doiTuanBd ? { startWeek: tuan, ...(doiMt ? { doiMt } : {}) } : {}), ...(doiTarget ? { targetScore: Number(target), lyDo: lyDo.trim() } : {}), ...(doiSoMt ? { soMt: soMt.trim() || null } : {}) };
    const coHs = Object.keys(hs).length > 0, coLt = Object.keys(lt).length > 0;
    const taiLai = () => { for (const k of ['/students', '/cycles', '/giao-viec']) invalidate(k); invalidateGop('/my-work'); };
    let dao: number | null = null;
    try {
      if (coHs) await api.patch(`/students/${student.id}`, { ...hs, ...lucMo({ dob: student.dob ?? '', email: student.email ?? '' }) });
      if (coLt) dao = (await api.patch<{ dao?: number }>(`/cycles/${cycle.id}`, { ...lt, ...lucMo({ startWeek: tuanCu, targetScore: cycle.target ?? null, soMt: cycle.soMt || null }) }))?.dao ?? null;
    } finally { taiLai(); }
    baoXong([t('Đã lưu'), doiTuanBd ? cauGiu() : null], [
      ...(coHs ? [{ ten: t('Thông tin'), tra: () => api.patch(`/students/${student.id}`, { ...Object.fromEntries(Object.keys(hs).map((k) => [k, (student as any)[k] ?? ''])), cu: hs }) }] : []),
      ...(dao ? [{ ten: t('Lộ trình'), tra: () => api.post(`/cycles/${cycle.id}/tuan-bat-dau/hoan-tac`, { dao }) }] : []),
    ], coLt && !dao ? [t('Số lượng MT')] : [], taiLai);
    onDone();
  };
  /** Lỗi máy chủ: gắn đúng ô; người khác vừa sửa ô đó thì nhớ giá trị mới để Lưu lần nữa là thay. P13: lỗi thang Cambridge gắn ô qua `details.o`. `huy` = đóng hộp xác nhận, không phải lỗi ô. */
  const baoLoi = (e: any) => {
    const xungDot = e?.status === 409 && !!e.details?.truong;
    if (xungDot) vuaBao.current[e.details.truong] = e.details.hien;
    const m = String(e?.message ?? ''), o = e?.huy ? null : e?.details?.o === 'target' ? { khoa: 'target', nhan: 'Target' } : oCuaLoi(m);
    if (o) setLoiMay({ ...o, lyDo: e?.details?.o === 'target' ? m : m.replace(/^[^:]+:\s*/, ''), xungDot });
  };
  const luu = async () => {
    lf.bam();
    if (loi.some((x) => x !== loiMay || !loiMay.xungDot)) return;
    setLoiMay(null);
    let doiMt: boolean | null;
    try { doiMt = await hoiDoiMt(); } catch (e: any) { toast.push('error', e.message); return; }
    if (doiMt === null) return;
    setBusy(true);
    if (chiO) {
      try { await luuChiO(doiMt); } catch (e: any) { baoLoi(e); toast.push('error', e.message); } finally { setBusy(false); }
      return;
    }
    const xong: string[] = [], lui: { ten: string; tra: () => Promise<unknown> }[] = [];
    let phan = t('Thông tin');
    try {
      const so = (x: string) => (x === '' ? null : Number(x));
      const dauVao = !doiDauVao ? undefined
        : kn.every((x) => x === '') && (thuong || dv.o === '') ? null   // xoá hết = bỏ cả đầu vào (kể cả W gộp)
        : { ...(thuong || duKn ? {} : { overall: so(dv.o) }), listening: so(dv.l), reading: so(dv.r), writing1: so(dv.w1), writing2: so(dv.w2), writing: coW12 ? null : so(dv.w), speaking: so(dv.s) };
      const tvvId = tvv?.kieu === 'tai_khoan' ? tvv.id : null;
      /* Ý 84: chỉ gửi ô đã đổi, kèm giá trị lúc mở (`cu`) để máy chủ biết người khác có vừa sửa ô đó không. */
      const o: Record<string, unknown> = { fullName, dob, email: email.trim(), consultantUserId: tvvId, ...(ghiChu ? { note: note || null } : {}),
        ...(nhapLienHe ? Object.fromEntries(TRUONG_LIEN_HE.map((k) => [k, lh[k].trim() || null])) : {}) };
      /* Hoàn tác phần thông tin / liên hệ: gửi lại giá trị cũ của ĐÚNG các ô vừa đổi (máy chủ ghi nhật ký cả hai lần). */
      const cuTt: Record<string, unknown> = { fullName: student.name, dob: student.dob ?? '', email: student.email ?? '', consultantUserId: student.tvv?.id ?? null,
        note: student.note ?? null, ...Object.fromEntries(TRUONG_LIEN_HE.map((k) => [k, student.lienHe?.[k] ?? null])) };
      const khoaDoi = Object.keys(o).filter((k) => String(o[k] ?? '') !== String(cuTt[k] ?? ''));
      const moiTt = Object.fromEntries(khoaDoi.map((k) => [k, o[k]])), truoc: Record<string, unknown> = lucMo(cuTt).cu;
      if (khoaDoi.length || dauVao !== undefined || doiGrammar) {
        const b = bl?.bands;
        await api.patch(`/students/${student.id}`, { ...moiTt, ...(dauVao !== undefined ? { dauVao } : {}), ...(doiGrammar ? { dauVaoGrammar: grammar.trim() || null } : {}),
          ...lucMo({ ...cuTt, dauVao: khoaDauVao(bl?.attemptId, [bl?.score, b?.listening, b?.reading, b?.writing, b?.speaking, b?.writing1, b?.writing2]), dauVaoGrammar: gCu }) });
        setGocHv((x) => ({ ...x, name: fullName, dob, email: email.trim(), note: note || null, tvv: tvv?.kieu === 'tai_khoan' ? { id: tvv.id, ten: tvv.ten } : null, ...(nhapLienHe ? { lienHe: { ...x.lienHe, ...lh } } : {}) }));
        if (dauVao !== undefined || doiGrammar) setGocLt((c: any) => ({ ...c, baseline: { ...bl, grammar: grammar.trim() || null,
          ...(dauVao === undefined ? {} : { attemptId: null, score: dauVao && 'overall' in dauVao ? so(overall) : null, bands: dauVao }) } }));
        for (const k of Object.keys(vuaBao.current)) if (k in cuTt || k === 'dauVao' || k === 'dauVaoGrammar') delete vuaBao.current[k];
        xong.push(t('thông tin'));
      }
      if (khoaDoi.length) lui.push({ ten: phan, tra: () => api.patch(`/students/${student.id}`, { ...Object.fromEntries(khoaDoi.map((k) => [k, truoc[k]])), cu: moiTt }) });
      /* Lộ trình — chỉ trường đã đổi (máy chủ kiểm lại). */
      /* B5-07: Tuần bắt đầu LT gửi RIÊNG để Hoàn tác chỉ đảo đúng lần đổi tuần (máy chủ trả `dao`); đổi cả Số lượng MT thì đi cùng, để MT mới xếp theo tuần mới. */
      const doiThi = !!(cycle && thi !== thiCu);
      let mtDoi: number[] = [];
      if (doiThi || doiTuanBd || doiSoMt) {
        phan = t('Lộ trình');
        const oSo = doiSoMt ? { soMt: soMt.trim() || null } : {}, cuLt = lucMo({ examDate: thiCu, startWeek: tuanCu, soMt: cycle.soMt || null });
        if (doiThi || (doiSoMt && !doiTuanBd)) {
          await api.patch(`/cycles/${cycle.id}`, { ...(doiThi ? { examDate: thi } : {}), ...(doiTuanBd ? {} : oSo), ...cuLt });
          setGocLt((c: any) => ({ ...c, ...(doiThi ? { examDate: thi || null, examMonth: null } : {}), ...(doiSoMt && !doiTuanBd ? { soMt: Number(soMt) || null } : {}) }));
        }
        if (doiTuanBd) {
          const r = await api.patch<{ dao?: number; mtDoi?: number[] }>(`/cycles/${cycle.id}`, { startWeek: tuan, ...oSo, ...(doiMt ? { doiMt } : {}), ...cuLt });
          setGocLt((c: any) => ({ ...c, startWeek: { ...c.startWeek, week_start: tuan }, ...(doiSoMt ? { soMt: Number(soMt) || null } : {}) }));
          mtDoi = r?.mtDoi ?? [];
          if (r?.dao) lui.push({ ten: t('Tuần bắt đầu LT'), tra: () => api.post(`/cycles/${cycle.id}/tuan-bat-dau/hoan-tac`, { dao: r.dao }) });
        }
        xong.push(t('lộ trình'));
      }
      if (doiTarget) {
        phan = 'Target';
        const moi = kt ? (target === '' ? null : Number(target)) : kck ? chuTargetKck(target === '' ? null : Number(target), true) : Number(target);
        if (targetThang) {
          const r = await api.post<{ dao?: number }>(`/cycles/${cycle.id}/target-revision`, { newTarget: moi, reason: lyDo.trim(), ...lucMo({ target: cycle.khongCamKet ? chuTargetKck(cycle.target ?? null, true) : cycle.target ?? null }) });
          setGocLt((c: any) => ({ ...c, target: target === '' ? null : Number(target), khongCamKet: !kt && kck }));
          if (r?.dao) lui.push({ ten: phan, tra: () => api.post(`/cycles/${cycle.id}/target-revision/hoan-tac`, { dao: r.dao }) });
          xong.push('Target');
        } else {
          const r = await api.post<{ id: number }>(`/students/${student.id}/de-xuat-sua`, { truong: 'target', moi: moi ?? '', lyDo: lyDo.trim() });
          lui.push({ ten: t('đề xuất Target'), tra: () => api.post(`/yeu-cau/${r.id}/rut`, {}).finally(() => invalidate('/yeu-cau')) });
          invalidate('/yeu-cau'); xong.push(t('đề xuất Target'));
        }
      }
      if (doiMon) {
        phan = t('Môn học');
        const r = await api.post<{ dao?: number }>(`/cycles/${cycle.id}/mon-dang-ky`, { monDangKy: mon, ...lucMo({ monDangKy: monCu }) });
        setGocLt((c: any) => ({ ...c, monDangKy: mon }));
        if (r?.dao) lui.push({ ten: phan, tra: () => api.post(`/cycles/${cycle.id}/mon-dang-ky/hoan-tac`, { dao: r.dao }) });
        xong.push(t('môn học'));
      }
      let cauLt: (string | null)[] = [];
      if (doiLt) {
        phan = t('Lộ trình');
        const r = await api.post<{ dao: number; cau: string; cu: string; moi: string }>(`/cycles/${cycle.id}/lo-trinh`, { route: lt, ...lucMo({ route: cycle.route }) });
        cauLt = [t('Đã đổi lộ trình {cu} → {moi}', { cu: r.cu, moi: r.moi }), r.cau];
        lui.push({ ten: phan, tra: () => api.post(`/cycles/${cycle.id}/lo-trinh/hoan-tac`, { dao: r.dao }) });
        xong.push(t('lộ trình'));
      }
      const hep = lamMoiSuaHoSo(student, khoaDoi, xong.some((x) => x !== t('thông tin')) || dauVao !== undefined || doiGrammar);
      baoXong([targetDeXuat && doiTarget ? t('Đã lưu · Target gửi Head duyệt') : t('Đã lưu'),
        ...(doiTuanBd ? [mtDoi.length ? t('Đã đổi Tuần bắt đầu LT, dời {ds}', { ds: mtDoi.map((x) => `MT${x}`).join(', ') }) : null, cauGiu()] : []), ...cauLt], lui,
        [doiThi && t('Dự kiến thi'), doiSoMt && !doiTuanBd && t('Số lượng MT'), (dauVao !== undefined || doiGrammar) && t('Điểm đầu vào')].filter((x): x is string => !!x),
        () => { lamMoiSuaHoSo(student, khoaDoi, xong.some((x) => x !== t('thông tin'))); if (doiTuanBd || doiLt || doiMon) invalidate('/ke-hoach-test'); });
      onDone(hep);
    } catch (e: any) {
      if (xong.length) { for (const k of ['/students', '/cycles', '/attempts', '/classes', '/hoc-vien-lop']) invalidate(k); invalidateGop('/my-work'); }
      baoLoi(e);
      toast.push('error', xong.length ? t('Đã lưu {ds} · {phan} chưa lưu: {loi}', { ds: xong.join(', '), phan, loi: e.message }) : e.message);
    } finally { setBusy(false); }
  };

  const daSua = fullName !== student.name || dob !== (student.dob ?? '') || email !== (student.email ?? '') || tvv?.kieu === 'tai_khoan' && tvv.id !== student.tvv?.id
    || (!tvv && !!student.tvv) || note !== (student.note ?? '') || tuan !== tuanCu || thi !== thiCu || target !== targetCu || kck !== kckCu || doiDauVao || doiGrammar
    || lhDoi.length > 0 || doiMon || doiLt || doiSoMt;

  /* Đợt 79b (K5): sang panel đề xuất là thay panel này → còn chữ chưa lưu thì hỏi như ✕ / Đóng. */
  const sangDeXuat = (tiep: () => void) => boChuRoi(tiep, t('Bỏ chữ, sang đề xuất'));

  if (suaDx && dx) {
    return (
      <DeXuatSuaPanel studentId={student.id} studentName={studentName} lop={lop} onClose={onClose} onDone={onDone}
        hienTai={{ target: cycle?.target ?? null, khongCamKet: kckCu, route: cycle?.route ?? null, tenLoTrinh: cycle?.label, kyThi: kt }}
        sua={{ id: dx.id, truong: 'target', moi: dx.moi, lyDo: dx.lyDo }} />
    );
  }

  /* CV-5c (d26): ô có thể thiếu — một chỗ dựng, dùng ở form đầy đủ và ở Bổ sung hồ sơ (chiThieu). Không có chiThieu thì `an` luôn false → form y như cũ. */
  const oNgaySinh = (
        <Truong nhan={t('Ngày sinh')} tuyChon loi={lf.loiCua(loi, 'ngay-sinh')}>
          <ONgay kieu="ngay" toiDa={homNay} id={lf.oId('ngay-sinh')} onBlur={lf.roi('ngay-sinh')} invalid={!!lf.loiCua(loi, 'ngay-sinh')}
            value={dob} onChange={sua(setDob)} />
        </Truong>
  );
  const oEmail = (
        <Truong nhan="Email" thieu={!email.trim()} loi={lf.loiCua(loi, 'email')}>{/* Rà chặn ⑥: trống vẫn lưu (việc Thiếu email) — không "*" bắt buộc, chỉ dấu "Thiếu" */}
          <input className="field w-full" type="email" inputMode="email" autoComplete="off" {...lf.o(loi, 'email')}
            value={email} onChange={(e) => sua(setEmail)(e.target.value)} placeholder={t('Ví dụ: an.nguyen@gmail.com')} />
        </Truong>
  );
  const oTuan = <>
          {doiTuan && (
            <Truong nhan={t('Tuần bắt đầu LT')} batBuoc={!!tuanCu} loi={lf.loiCua(loi, 'tuan')}>
              <ONgay kieu="tuan" id={lf.oId('tuan')} onBlur={lf.roi('tuan')} invalid={!!lf.loiCua(loi, 'tuan')} value={tuan} onChange={sua(setTuan)} />
            </Truong>
          )}
  </>;
  /* N239: Số lượng MT — số MT HV mua, máy xếp đủ số này (trống = mặc định lộ trình). */
  const oSoMt = coSoMt && (
          <Truong nhan={t('Số lượng MT')} tuyChon thieu={cycle.soMt === 0 && !soMt.trim()} loi={lf.loiCua(loi, 'so-mt')} luat={cycle.ratio ? undefined : t('Trống = mặc định lộ trình. Tăng thì hệ thống xếp thêm MT.')}>
            <input className="field max-w-[8rem] tabular-nums" type="number" inputMode="numeric" step={1} min={1} max={20} aria-label={t('Số lượng MT')}
              {...lf.o(loi, 'so-mt')} value={soMt} onChange={(e) => sua(setSoMt)(e.target.value)} />
          </Truong>
  );
  const oTarget = <>
          {(targetThang || targetDeXuat) && !(targetDeXuat && dx) ? (
            <Truong nhan={kt ? `Target (${kt.ten} ${kt.min}–${kt.max})` : 'Target'} tuyChon as="div" loi={lf.loiCua(loi, 'target')}
              luat={kt ? t('Số nguyên. Bỏ trống = chưa có Target.') : `${t('Band 0–9, bước 0,5.')}${oKck ? ` KCK: ${dichChu(GIAI_THICH_KCK)}.` : ''}`}
              phu={[targetDeXuat ? t('Lưu thành Đề xuất sửa — Head duyệt rồi Target mới đổi.') : null,
                dx ? t('Chờ duyệt: {x}', { x: kt ? dx.moi : chuDeXuat(dx.moi) }) : null].filter(Boolean).join(' · ') || undefined}>
              <span className="flex flex-wrap items-center gap-3">
                <input className="field max-w-[8rem]" type="number" inputMode={kt ? 'numeric' : 'decimal'} step={kt ? 1 : 0.5} min={kt?.min ?? 0} max={kt?.max ?? 9} aria-label="Target"
                  {...lf.o(loi, 'target')} value={target} onChange={(e) => sua(setTarget)(e.target.value)} />
                {kt ? null : oKck ? <OKck chon={kck} onChange={sua(setKck)} /> : kckCu && <span className="text-sm text-slate-300">KCK</span>}
              </span>
            </Truong>
          ) : (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-200">
              <span>Target: {targetCu || kckCu ? <strong className="tabular-nums"><TargetText band={cycle.target ?? null} kck={kckCu} kyThi={kt} /></strong> : <span className="text-slate-500">{t('chưa có')}</span>}</span>
              {dx ? <span className="text-slate-400">· {t('Chờ duyệt:')} <strong className="text-slate-200">{kt ? dx.moi : chuDeXuat(dx.moi)}</strong></span>
                : <span className="text-slate-500">· {t('Head / TVV sửa')}</span>}
              {dx?.cuaToi && <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={() => sangDeXuat(() => setSuaDx(true))}>{t('Sửa đề xuất')}</button>}
            </div>
          )}
          {doiTarget && (
            <Truong nhan={t('Lý do đổi Target')} batBuoc={targetDeXuat} loi={lf.loiCua(loi, 'ly-do-target')}
              phu={targetDeXuat ? t('Head đọc lý do này khi duyệt.') : undefined}>
              <input className="field w-full" maxLength={2000} {...lf.o(loi, 'ly-do-target')} value={lyDo}
                onChange={(e) => setLyDo(e.target.value)} placeholder={t('Ví dụ: Gia đình đổi kế hoạch thi')} />
            </Truong>
          )}
          {targetDeXuat && onDeXuatSua && (
            <button type="button" className="btn btn-sm btn-ghost self-start min-h-[44px] sm:min-h-0" onClick={() => sangDeXuat(onDeXuatSua)}>
              {/* #9 (G4-12): người đổi thẳng được lộ trình (ô trên) — đề xuất chỉ còn Target / thông tin khác. */}
              {coLt ? t('Đề xuất sửa Target / thông tin khác…') : t('Đề xuất sửa lộ trình / thông tin khác…')}</button>
          )}
  </>;
  const an = (k: string) => (chiO ?? thieuLucMo).includes(k);
  const chanForm = {
        daSua,
        conThieu: lf.conThieu(loi),
        phu: tiep?.conLai ? <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={tiep.boQua} disabled={busy}>{t('Bỏ qua ›')}</button> : undefined,
        chinh: chiO && !chiO.length ? undefined : <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luu} disabled={busy}>{busy ? t('Đang lưu…') : tiep?.conLai ? t('Lưu · HV tiếp ›') : t('Lưu')}</button>,
  };
  const phanDay = (
    <>
      <Khoi tieuDe={t('Học viên')}>
        <Truong nhan={t('Họ tên')} batBuoc loi={lf.loiCua(loi, 'ho-ten')}>
          <input className="field w-full" {...lf.o(loi, 'ho-ten')} value={fullName} onChange={(e) => sua(setFullName)(e.target.value)} />
        </Truong>
        {!an('ngay-sinh') && oNgaySinh}
        {!an('email') && oEmail}
        <Truong nhan={t('TVV')} tuyChon loi={lf.loiCua(loi, 'tvv')}
          phu={[student.consultantName ? t('Ghi cũ: “{ten}”', { ten: student.consultantName }) : null,
            !(student.tvvChon ?? []).length ? t('Chưa có tài khoản Tư vấn viên — Quản trị tạo ở Tài khoản') : null].filter(Boolean).join(' · ') || undefined}>
          <ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} anh ds={student.tvvChon ?? []} choTrong={t('— Chưa chọn —')}
            placeholder={t('Chọn tư vấn viên')} ariaLabel="TVV" id={lf.oId('tvv')} invalid={!!lf.loiCua(loi, 'tvv')}
            value={tvv} onChange={sua(setTvv)} khongKhop={(go) => t('Không có tư vấn viên khớp “{go}”', { go })} />
        </Truong>
        {ghiChu && (
          <Truong nhan={t('Ghi chú')} tuyChon loi={lf.loiCua(loi, 'ghi-chu')}>
            <textarea className="field w-full" rows={3} {...lf.o(loi, 'ghi-chu')} value={note} onChange={(e) => sua(setNote)(e.target.value)} />
          </Truong>
        )}
      </Khoi>
      {nhapLienHe && (
        <Khoi tieuDe={t('Liên hệ')}>
          <Truong nhan={dichChu(NHAN_LIEN_HE.phone)} tuyChon loi={lf.loiCua(loi, 'phone')}>
            <input className="field w-full tabular-nums" type="tel" inputMode="tel" autoComplete="off" maxLength={LIEN_HE_TOI_DA.sdt} {...lf.o(loi, 'phone')}
              value={lh.phone} onChange={(e) => sua(setLh)({ ...lh, phone: e.target.value })} placeholder={t('Ví dụ: 0901 234 567')} />
          </Truong>
          {HIEN_PH && <>{/* L42 (chủ SP 07/12): tạm ẩn ô PH — dữ liệu cũ giữ, không gửi (chỉ gửi ô đã đổi). */}
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <Truong nhan={dichChu(NHAN_LIEN_HE.parentName)} tuyChon>
              <input className="field w-full" maxLength={LIEN_HE_TOI_DA.parentName} autoComplete="off"
                value={lh.parentName} onChange={(e) => sua(setLh)({ ...lh, parentName: e.target.value })} placeholder={t('Ví dụ: Phạm Văn Long')} />
            </Truong>
            <Truong nhan={dichChu(NHAN_LIEN_HE.parentRelation)} tuyChon>
              <input className="field w-full" list="quan-he-goi-y" maxLength={LIEN_HE_TOI_DA.parentRelation} autoComplete="off"
                value={lh.parentRelation} onChange={(e) => sua(setLh)({ ...lh, parentRelation: e.target.value })} placeholder={t('Ví dụ: Bố')} />
              <datalist id="quan-he-goi-y">{QUAN_HE_GOI_Y.map((x) => <option key={x} value={x} />)}</datalist>
            </Truong>
          </div>
          <Truong nhan={dichChu(NHAN_LIEN_HE.parentPhone)} tuyChon loi={lf.loiCua(loi, 'parentPhone')}>
            <input className="field w-full tabular-nums" type="tel" inputMode="tel" autoComplete="off" maxLength={LIEN_HE_TOI_DA.sdt} {...lf.o(loi, 'parentPhone')}
              value={lh.parentPhone} onChange={(e) => sua(setLh)({ ...lh, parentPhone: e.target.value })} placeholder={t('Ví dụ: 0912 345 678')} />
          </Truong></>}
        </Khoi>
      )}
      {cycle ? (
        <Khoi tieuDe={t('Lộ trình đang học')}
          luat={kt ? t('{ten}: Target theo điểm Cambridge {min}–{max} — không quy đổi band IELTS, không tính SOS.', { ten: kt.ten, min: kt.min, max: kt.max })
            : cycle.ratio
            ? t('Lớp thường: Target chỉ để theo dõi.')
            : t('Đổi Target phải ghi lý do.')}>
          {coLt ? (
            <div role="radiogroup" aria-label={t('Lộ trình đang học')} className="flex flex-wrap gap-1.5">
              {ROUTE_LO_TRINH_MOI.filter((k) => k !== ROUTE_KHAC).map((k) => (
                <NutChon dau={null} key={k} chon={lt === k} className="max-sm:flex-1" onClick={() => sua(setLt)(k)}>{k}</NutChon>
              ))}
            </div>
          ) : (
            <p className="m-0 text-sm text-slate-200">
              {cycle.ratio ? (cycle.programmeName ?? dichChu(cycle.label)) : dichChu(cycle.label)}
              {cycle.endWeek && <span className="text-slate-500"> · {t('kết thúc {tuan}', { tuan: tuanLich(cycle.endWeek.weekStart, homNay) })}</span>}
            </p>
          )}
          {doiLt && <KhoiKhiLuu vang dong={[t('MT đã có điểm giữ nguyên lịch và kỳ vọng'), t('MT chưa thi xếp lại theo lịch {lt}, không về tuần đã qua', { lt })]} />}
          {!an('tuan') && oTuan}
          <Truong nhan={t('Dự kiến thi')} tuyChon loi={lf.loiCua(loi, 'thi')}>
            <ONgay kieu="ngay-hoac-thang" id={lf.oId('thi')} value={thi} goiY={t('dd/mm/yyyy hoặc mm/yyyy')} onChange={sua(setThi)} />
          </Truong>
          {!an('target') && oTarget}
          {!an('so-mt') && oSoMt}
          {coMon && (
            <Truong as="div" nhan={cycle.route ? `${t('Môn học')} · FT ${doiLt ? lt : cycle.label}` : t('Môn học')} loi={lf.loiCua(loi, 'mon')}>
              <NutMon ariaLabel={t('Môn học')} value={mon} onChange={sua(setMon)} ds={cycle.route ? null : cycle.monLop} />
            </Truong>
          )}
          {doiMon && monTom && <KhoiKhiLuu dong={monTom.dong} vang />}
          {coDauVao && (
            <Truong as="div" nhan={t('Điểm đầu vào')} tuyChon loi={lf.loiCua(loi, 'dau-vao')} luat={thuong ? t('Có W1 W2 thì W tự tính') : t('Đủ L R W S thì Overall tự tính')}
              phu={mt0Dv ? t('Đang lấy MT0 {d}', { d: fmtBand(mt0Dv.overall) ?? '' }) : bl?.attemptId ? t('Đang lấy từ MT{n} · gõ tay thì thay', { n: bl.attemptNo ?? '' }) : undefined}>
              <span className="grid grid-cols-4 gap-2 sm:grid-cols-8" id={lf.oId('dau-vao')} onBlur={lf.roi('dau-vao')}>
                {(['l', 'r', 'w1', 'w2', 'w', 's', 'g'] as const).map((k) => k === 'g' ? (
                  <label key={k} className="flex flex-col gap-1 text-xs text-slate-400">
                    Grammar
                    <input className="field w-full" maxLength={20} aria-label={`${t('Điểm đầu vào')} Grammar`}
                      value={grammar} onChange={(e) => sua(setGrammar)(e.target.value)} />
                  </label>
                ) : k === 'w' && coW12 ? (
                  <label key={k} className="flex flex-col gap-1 text-xs text-slate-400">
                    W
                    <strong className="flex h-9 items-center tabular-nums text-sm text-slate-100" aria-label={t('W tự tính')}>{fmtBand(w!)}</strong>
                  </label>
                ) : (
                  <label key={k} className="flex flex-col gap-1 text-xs text-slate-400">
                    {k.toUpperCase()}
                    <input className="field w-full tabular-nums" inputMode="decimal" aria-label={`${t('Điểm đầu vào')} ${k.toUpperCase()}`}
                      aria-invalid={!!lf.loiCua(loi, 'dau-vao')} value={dv[k]} onChange={(e) => sua(setDv)({ ...dv, [k]: e.target.value.replace(',', '.') })} />
                  </label>
                ))}
                {!thuong && (
                  <label className="flex flex-col gap-1 text-xs text-slate-400">
                    Overall
                    {duKn
                      ? <strong className="flex h-9 items-center tabular-nums text-sm text-slate-100" aria-label={t('Overall tự tính')}>{overall}</strong>
                      : <input className="field w-full tabular-nums" inputMode="decimal" aria-label={`${t('Điểm đầu vào')} Overall`} aria-invalid={!!lf.loiCua(loi, 'dau-vao')}
                          value={dv.o} onChange={(e) => sua(setDv)({ ...dv, o: e.target.value.replace(',', '.') })} />}
                  </label>
                )}
              </span>
            </Truong>
          )}
        </Khoi>
      ) : cycle ? (
        /* SUA-NHO-QUYEN → SUA-LUU-TRU: em đã lưu trữ (chỉ sửa thông tin không đụng lộ trình) — lộ trình đứng yên, hiện chỉ đọc; trước đây rơi vào câu "Em chưa có lộ trình". */
        <Khoi tieuDe={t('Lộ trình đang học')}>
          <p className="m-0 text-sm text-slate-200">
            {cycle.ratio ? (cycle.programmeName ?? dichChu(cycle.label)) : dichChu(cycle.label)}
            {cycle.endWeek && <span className="text-slate-500"> · {t('kết thúc {tuan}', { tuan: tuanLich(cycle.endWeek.weekStart, homNay) })}</span>}
          </p>
        </Khoi>
      ) : (
        <Khoi tieuDe={t('Lộ trình đang học')}>
          <p className="m-0 text-sm text-slate-400">{t('HV chưa có lộ trình — Dự kiến thi, Target, Điểm đầu vào sửa được sau khi HV vào lớp.')}</p>
        </Khoi>
      )}
    </>
  );
  if (ct) {
    return (
      <KhungPanel hd="sua-thong-tin" tieuDe={ct.tieuDe} dau={{ dong2: [ct.ngCanh], loai: t('Việc') }} onDong={onClose} quyChe={quyCheBoSungHoSo()} chan={chanForm}>
        <div className="grid gap-4 pt-3 md:grid-cols-[auto_minmax(0,1fr)]">
          <CotDsHv>{ct.dsHv}</CotDsHv>
          <div className="flex min-w-0 flex-col gap-3">
            {chiO && !chiO.length && <p className="m-0 text-sm text-slate-300">{t('Không còn ô nào bạn cần điền.')}</p>}
            {an('ngay-sinh') && oNgaySinh}
            {an('email') && oEmail}
            {/* VH3 (#9): không quyền đổi tuần — nói ai sửa được (Head · GVCN · TVV, `doiTuanBatDau`). */}
            {an('tuan') && (doiTuan ? oTuan : <p className="m-0 text-sm text-slate-300">{t('Tuần bắt đầu LT')}: <span className="text-slate-500">{t('chưa có — Head, Admin, GVCN hoặc TVV của HV sửa được')}</span></p>)}
            {an('target') && oTarget}
            {an('so-mt') && oSoMt}
            {/* VH3 (#8): HV đang học lớp nhưng chưa có lộ trình chạy — máy chủ vẫn đòi Tuần bắt đầu (FT: Target); ô sửa chỉ có khi có lộ trình → chỉ bước thật. */}
            {an('lo-trinh') && <p className="m-0 text-sm text-slate-300">{t('Tuần bắt đầu LT · Target: HV chưa có lộ trình đang chạy —')} <Link className="link font-semibold" to={duongHoSoHocVien(student.id)}>{t('mở Lộ trình mới ở hồ sơ HV ›')}</Link></p>}
            {!chiO && <details className="bg-chi-tiet" open={!thieuLucMo.length || undefined}>
              <summary><b className="font-semibold text-slate-100">{t('Thông tin khác')}</b><MuiChev noi mo={false} cl="ml-auto" /></summary>
              <div className="flex flex-col gap-3">{phanDay}</div>
            </details>}
          </div>
        </div>
        {hop}
      </KhungPanel>
    );
  }
  return (
    <KhungPanel hd="sua-thong-tin" tieuDe={tiep && tiep.tong > 1 ? `${NHAN_VIEC.info} · ${t('HV {stt}/{tong}', { stt: tiep.stt, tong: tiep.tong })}` : NHAN_VIEC.info} hocVien={studentName} lop={lop} onDong={onClose}
      /* GD-4b Q68: đi theo việc Bổ sung hồ sơ (`tiep` — chỉ PanelBoSungHoSo truyền) → dòng quy chế. */
      quyChe={tiep ? quyCheBoSungHoSo() : null}
      chan={chanForm}>
      {phanDay}
      {hop}
    </KhungPanel>
  );
}

/** Giá trị đề xuất Target ("7" · "6.5 KCK" · "KCK") → chữ hiện "7.0" · "6.5 · KCK". */
function chuDeXuat(moi: string): string {
  const t = tachKck(moi);
  const so = t.so === '' || t.so == null ? null : Number(t.so);
  return [so != null && Number.isFinite(so) ? fmtBand(so) : null, t.kck ? 'KCK' : null].filter(Boolean).join(' · ') || moi;
}

/** Band → chữ cho ô ('' khi trống). */
function s5(v: number | null | undefined): string { return v == null ? '' : String(v); }

/** Câu lỗi máy chủ mở đầu bằng tên ô ("Email: …", "Ngày sinh: …") → ô đó. */
function oCuaLoi(m: string): { khoa: string; nhan: string } | null {
  /* Câu lỗi đã qua dich() ở api.ts: so cả tên ô tiếng Việt lẫn bản dịch. */
  const o: [string, string][] = [['Họ tên', 'ho-ten'], ['Ngày sinh', 'ngay-sinh'], ['Email', 'email'], ['TVV', 'tvv'], ['Dự kiến thi', 'thi'],
    ['Điểm đầu vào', 'dau-vao'], ['SĐT HV', 'phone'], ['SĐT phụ huynh', 'parentPhone'], ['Tuần bắt đầu LT', 'tuan'], ['Số lượng MT', 'so-mt'], ['Môn học', 'mon'], ['Ghi chú', 'ghi-chu']];
  const x = o.find(([vi]) => m.startsWith(vi) || m.startsWith(dichChu(vi)));
  if (!x) return m.includes('Target') ? { khoa: 'target', nhan: 'Target' } : null;
  return { khoa: x[1], nhan: dichChu(x[0] === 'SĐT HV' ? NHAN_LIEN_HE.phone : x[0] === 'SĐT phụ huynh' ? NHAN_LIEN_HE.parentPhone : x[0]) };
}
