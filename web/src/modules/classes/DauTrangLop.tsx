import { MuiTenMo } from '../../ui/HangNhom.tsx';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { NhanGt } from '../../ui/NhanGt.tsx';
import { moLuoiDiemLop } from '../cham/moLuoiDiemLop.ts';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { DaiChiXem } from '../../ui/ui.tsx';
import { ChipBadgeLop, DemMuc } from '../../ui/Nhan.tsx';
import { OSo } from '../../ui/OSo.tsx';
import type { DongSoLieu } from '../../ui/SoLieu.tsx';
import { MenuDong, NUT_BA_CHAM, NUT_DAU_HO_SO, type MucMenu } from '../../ui/MenuDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { api, invalidate, invalidateGop, khopTienTo, onInvalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ThanhTruocSau } from '../../ui/ThanhTruocSau.tsx';
import { CHE_DO_NHAN, type CheDoHocVien } from './TabHocVienLop.tsx';
import { useSession } from '../../lib/session.tsx';
import { TenGiaoVien } from './TenGiaoVien.tsx';
import { DongChoDoi, type ChoDoiLop } from './TeacherAssignPanel.tsx';
import { DaiLopChuyen, type MoBanGiao } from './DaiChuyenLop.tsx';
import { DaiHenKetThuc, type TinhTrangXoaKetThuc } from './XoaKetThucLopPanel.tsx';
import { TAB_HO_SO_LOP_NHAN, chuNhanSos, duongLichTest, tomTatThieuLop, duongHoSoHocVien, trangCha, type TabHoSoLop, badgeLop, badgeHienTheoVai, tuanChamLop, xemYThucTheoVai, vaiXemHocVien, khungCua, laVaiQuanLy, menuHoSoLop, nhomGiaoVienBoMon, ketQuaGanNhat, type KetQuaVao, type ViecMenuLop, type NhomGiaoVien, tuanLich, type BadgeLop, type DaiLop, ngay } from '@shared/domain/index.ts';
import { dich, dichTenBai, t } from '@shared/i18n/index.ts';
import { duongViecLop, useViecLop } from './ThanhViecLop.tsx';
import { NutTask, type EmLop } from '../congViec/NutTask.tsx';
import type { LoaiTask } from '../congViec/mucTask.ts';
import { XepLichLop, type NguoiXepLich } from './XepLichLop.tsx';
import { duongDiemTheoLuot, type DanhSachLuot } from '../cham/LuoiChamLop.tsx';
import type { ThieuDiem } from '../test/lichTest/KhoiThieuDiem.tsx';
import type { RosterRow } from '../students/ClassRoster.tsx';

/** `GET /classes/:id/overview` (server/src/classes/classes.ts → classOverview). */
export type HoSoLop = {
  id: number; code: string; kind: string; route: string | null; isFastTrack: boolean; startDate: string | null; note: string | null;
  /** OV-6b2: lớp liên tục (PET, KET…) — không Lộ trình tiếp theo, nhãn "tuần n". */
  lienTuc?: boolean;
  /** Đợt 50a: chương trình không có Test; `coBai` = Head đã thêm bài nào chưa. */
  khongCoTest?: boolean; coBai?: boolean;
  branchId: number; branchCode: string; branchName: string;
  summary: {
    studentCount: number; phase: string; /** Đợt 50b: "Unit 1 tuần này". */ phaseLabel?: string;
    currentWeek: number | null; totalWeeks: number | null; /** Đợt 50a: số tuần của lớp không có Test. */ soTuan?: number; needsPlacement: boolean;
    missing: { key: string; label: string; who: string }[]; missingSkills: string[];
    /** PR-LT: số em thật sự cần xếp lớp tiếp (Q9), số em chưa có lộ trình tiếp theo (chỉ hai tuần cuối khoá, Q5). */
    canXepLop: number; soChuaLoTrinhTiep: number;
  } | null;
  skills: { skill: string; sessionsPerWeek: number }[];
  coreTeachers: { id: number; name: string }[];
  skillTeachers: { skill: string; id: number; name: string }[];
  programme: { code: string; name: string; weeks: number | null; scoringMode: string; /** Đạt từ của lớp thường (0–1). */ nguongDat?: number; checkpoints?: string[]; tenBai?: Record<string, string> } | null;
  soCaseMo: number;
  /** B4: cùng hai số với hộp lớp ở Học viên & Lớp (`viecHocVienTheoLop`) — badge `cho-duyet` / `qua-han`. */
  soChoDuyet: number; soEmQuaHan: number;
  /** Lớp thường ở Cuối khoá / hết khoá: số em có đủ điểm bài Cuối khoá (null ở chặng khác). */
  cuoiKhoa: { du: number; tong: number; canQl?: number } | null;
  canhBaoYThuc: number;
  /** N585 ⑥: BPXL phụ trách lớp — ai xem được lớp cũng thấy; null = chưa ai nhận. */ bpxl?: string | null;
  /** Đợt 42b: HV có bậc Ý thức (ô Ý thức của thẻ đầu lớp). */ soHvCoBac: number;
  /** BAO-CAO-PH: có tab "Báo cáo PH" (chương trình có mẫu + người xem có quyền) + chip đợt đang mở / vừa quá hạn. */
  baoCaoPh?: { coTab: true; /** N234 A2: tên tab theo loại lớp (`tenTabBaoCaoPh`). */ tab: string; dot: string | null; nhan: string | null; han: string | null; quaHan: number } | null;
  /** P3: lớp có góp ý hàng tuần cũ → ⋯ › Lịch sử góp ý tuần. */
  coGopY?: boolean;
  /** PR-D: lịch đổi phân công đang chờ (hàng GV + Thông tin lớp › Phân công). */
  phanCongCho?: ChoDoiLop[];
  /** PR-CT: dữ liệu dải Kết thúc khoá / Bàn giao / Sắp nhận (mockup 20 — A, H); null khi lớp đã kết thúc. */
  dai: DaiLop | null;
  status?: string; finishedAt?: string | null;
  viewer: {
    canPlanWeek: boolean; canSuaLoTrinh?: boolean; canAddStudents: boolean; canAssign: boolean; /** N461: gán BPXL — Admin đổi được GV mà không gán BPXL. */ canGanXepLich?: boolean; canAssignSubject?: boolean; canEditProgress: boolean;
    /** RA-2511 Q3 (N52): đổi chương trình / lịch MT mặc định — CX không. */ canDoiChuongTrinh?: boolean;
    /** SUA-LICH-LOP: sửa khai giảng / tuần Progress / Final (GVCN lớp, Admin chi nhánh, QL) — máy chủ `duocSuaLichLop`. */
    canEditSchedule?: boolean;
    /** OV-13p: `student.edit` ở lớp — `canAddStudents` chỉ là thêm học viên (`student.add`). */
    coTheSuaHocVien?: boolean;
    editableSkills: string[]; isCoreTeacher: boolean;
    /** N550: lớp từng dạy, chỉ còn xem nhờ việc cũ. */ khongTask?: true;
    canReportCase: boolean; canRecordViolation: boolean; canEnterScores: boolean; canManageDiscipline?: boolean;
    /** OV-10b: ⋯ dòng của Admin / TVV / CX (`student.edit_info` · `student.edit_more`). */
    coTheSuaThongTin?: boolean; coTheSuaThem?: boolean; coTheSuaLoTrinh?: boolean; coTheNhapThiThat?: boolean; laGvLop?: boolean;
    /** OV-13i: Sửa thông tin cả lớp — GVCN / QL / TVV / CX đúng phạm vi (máy chủ `duocSuaCaLop`). */
    coTheSuaCaLop?: boolean;
    /** PR-LT: nút Chuyển tiếp lớp/badge — `class.edit`; Admin có canEditProgress (N496 ⑪) nhưng không có cờ này. */
    coTheChuyenTiep: boolean;
    /** N143: Chuyển lớp (một em / chọn nhiều em lớp FT) — `class.edit` hoặc Admin chi nhánh (máy chủ `duocChuyenLop`). */
    coTheChuyenLop?: boolean;
    coTheTamDung?: boolean;
    /** PR-UX3: ⋮ Xoá lớp — chỉ Quản trị hệ thống (máy chủ kiểm lại). */
    coTheXoaKetThuc?: boolean;
    /** PR-LUI-b (06/10): Quản lý của lớp cũng ⋮ Kết thúc lớp (lớp còn hoạt động) và ⋮ Mở lại lớp (lớp đã kết thúc). */
    coTheKetThucLop?: boolean; coTheMoLaiLop?: boolean; coTheSuaDiemKetThuc?: boolean;
    /** PR-DL: khối điểm cuối trang (PR-OV3a: mở sẵn, bỏ mục ⋯) — cùng luật `requireXemLuotCham`. */
    coTheXemDiem?: boolean;
    /** 40a-1: người xem thấy dòng "Thiếu điểm" của lớp (Head, GĐCN, Admin, Quản trị, GVCN lớp). */
    coThieuDiem?: boolean;
  };
};
/** `phan-cong`: panel Thông tin lớp mở sẵn phần Phân công (badge "Thiếu GV", `?viec=phan-cong`). */
/** `lich-su-gop-y`: Góp ý hàng tuần gỡ khỏi giao diện 24/10 (chủ SP) — dữ liệu cũ chỉ còn xem ở Lịch sử góp ý tuần. */
/** `chuyen-tiep`: dải nhắc / badge lớp thường → trang Cuối khoá (lớp FT không còn Chuyển tiếp lớp — R5.3). */
export type ViecDauTrang = ViecMenuLop | 'chuyen-tiep' | 'ban-giao' | 'phan-cong' | 'lich-su-gop-y';

/**
 * ĐẦU TRANG HỒ SƠ LỚP (đặc tả §3.7, mockup 06c §1; PR-HVL K2-14, B4, E7, K2-13). Nằm ở: Học viên & Lớp → Hồ sơ lớp → đầu trang.
 *   dòng 1  "Hồ sơ lớp" · mã · chương trình | nút CỐ ĐỊNH Nhập điểm · + Case · ⋯ (PR-OV3a, M2 §1 — không đổi theo chặng; 375: một hàng đủ rộng)
 *   ⋯       `menuHoSoLop`: Lớp (Thông tin lớp · Sửa thông tin học viên · + Học viên) → Lộ trình (thường: Lộ trình tiếp theo · Kỳ vọng đầu ra;
 *           FT: Chuyển tiếp lớp) → Công cụ (Xuất Excel) → (đường kẻ) Mở lại / Xoá / Kết thúc lớp
 *   dòng 2  chi nhánh · LT (bọc `<abbr>` "Lộ trình 1") · n học viên · tuần {n}/{tổng} · khai giảng — hộp nhỏ "GVCN tên"; lớp thường cuối khoá: "Cuối khoá: 6/8 em có đủ điểm"
 *   dòng 3  GV bộ môn một dòng không xuống hàng, gom theo người; hẹp thì "+k" (bấm ra đủ danh sách)
 *   dòng 4  tối đa 2 badge theo vai, phần còn lại "+n" (menu)
 * Mỗi nút chỉ hiện khi người xem làm được (Q9).
 */
export function DauTrangLop({ data, oCuoiKhoa = false, onViec: onViecGoc, onBanGiao, onBanGiaoGv, onDoiGv }: {
  /** Đang mở Kết quả đầu ra lớp thường: số đã chốt và hạn ở đầu thẻ, không vẽ lại dải "Chốt lộ trình". */ oCuoiKhoa?: boolean;
  data: HoSoLop; onViec: (v: ViecDauTrang) => void;
  /** PR-CT: mở panel Bàn giao từ dải (lớp NGUỒN mặc định là lớp đang xem; `mon` = bảng GVBM). */
  onBanGiao: (o: MoBanGiao) => void;
  /** PR-B: mở panel bàn giao khi đổi GV (id việc). */
  onBanGiaoGv?: (id: number) => void;
  /** AUDIT-1611 B3-11: bấm "Đổi" ở thẻ GV đầu trang → panel Phân công mở sẵn ô đó ("gvcn" | mã kỹ năng). */
  onDoiGv?: (khoa: string) => void;
}) {
  /*
   * RKC-4b (PTA 07/11): thao tác VÒNG ĐỜI ở lớp đã kết thúc (+ Học viên, Cuối khoá, Chuyển tiếp) — máy chủ hỏi "Mở lại lớp để …?" (`deViec`), đồng ý thì
   * mở lại rồi làm tiếp ngay tại đây. Phân công: máy chủ hỏi lúc lưu. Bấm Đóng ở hộp hỏi → không làm gì.
   */
  const toastVd = useToast();
  const VONG_DOI: Partial<Record<ViecDauTrang, string>> = { 'hoc-vien': t('thêm học viên'), 'lo-trinh-ca-lop': t('chốt lộ trình cả lớp'), 'chuyen-tiep': t('chuyển tiếp lớp') };
  const onViec = (v: ViecDauTrang) => {
    const viec = data.status === 'finished' ? VONG_DOI[v] : undefined;
    if (!viec) { onViecGoc(v); return; }
    void api.post(`/classes/${data.id}/mo-lai`, { deViec: viec })
      .then(() => { invalidate('/classes'); invalidate('/hoc-vien-lop'); onViecGoc(v); })
      .catch((e: any) => { if (e?.status !== 409) toastVd.push('error', e?.message ?? t('Không lưu được')); });   // 409 = bấm Đóng ở hộp hỏi
  };
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const { session } = useSession();
  const { homNay } = useNgayNghiepVu();
  const thuong = data.programme?.scoringMode === 'ratio';
  const s = data.summary;
  const gvcn = data.coreTeachers[0] ?? null;
  const tomTat = useTomTatLop(data, homNay);
  /* OV-13b · LOP-1-LOP: badge "n việc quá hạn" = `soQuaHanLop` của viec-theo-em (Đợt 71f: cùng danh sách và cách đếm với cột Công việc, `quaHanKhoi`; GV chỉ việc
     của mình) — cùng đường cột Công việc nên một GET; QL / QT thôi đọc `/my-work?nguoi=tat-ca` cả chi nhánh (GV vẫn có `/my-work` của khung App). */
  const viec = useViecLop(data.id);
  const soViecQuaHan = viec.data?.soQuaHanLop ?? 0;
  /* Thao tác Case / PA… chỉ vô hiệu `/my-work` — trước PR badge đọc `/my-work` nên tự tải lại; giữ vậy và vô hiệu đúng đường này để badge + thanh "Việc của
     tôi" cùng tải lại (một GET). Lưu điểm vô hiệu `/classes` rồi `/my-work` cùng nhịp → đường đã tải lại theo `/classes`, bỏ qua để không gọi đôi. */
  useEffect(() => {
    const duong = duongViecLop(data.id);
    let vuaTai = false;
    return onInvalidate((x) => {
      if (x !== null && khopTienTo(duong, x)) { vuaTai = true; queueMicrotask(() => { vuaTai = false; }); }
      else if (x === '/my-work' && !vuaTai) invalidate(duong);
    });
  }, [data.id]);
  /* E-10 (N52): vai xem như Head theo cờ máy chủ (Head / Quản trị / CX), không chỉ danh sách vai — CX thấy cùng badge việc của lớp như Công việc "Tất cả". */
  const laQl = laVaiQuanLy(session?.roles) || !!session?.nav?.workOps || !!session?.nav?.workCx;
  const bGoc = badgeLop({
    vai: laQl ? 'ql' : 'gv', needsPlacement: !!s?.needsPlacement, canXepLop: s?.canXepLop ?? 0, missingSkills: s?.missingSkills ?? [],
    /* GD-6 (XM-2, PTA 14/11): GV không có badge "n việc quá hạn của lớp" — máy chủ đếm việc của chính GV, trùng số quá hạn của cột Công việc; QL giữ (cả lớp). */
    phase: s?.phase ?? 'running', phaseLabel: s?.phaseLabel, soChoDuyet: data.soChoDuyet, soViecQuaHan: laQl ? soViecQuaHan : 0,
    thieuLop: (s?.missing ?? []).map((m) => m.key),
    soChuaLoTrinhTiep: s?.soChuaLoTrinhTiep ?? 0,
    chuongTrinh: data.programme?.code ?? null,
  });
  /* PR-S5F-a (mockup 20): lớp đã có dải "Lộ trình tiếp theo" (OV-3b) thì bỏ chip "n HV cần xếp lớp tiếp" — hai chỗ nói cùng một việc. */
  const boXep = (ds: BadgeLop[]) => (data.dai?.loTrinh ? ds.filter((x) => x.key !== 'xep-lop') : ds);
  const vai = vaiXemHocVien(session?.roles);
  const boCham = (ds: BadgeLop[]) => ds.filter((x) => badgeHienTheoVai(vai, x.key));
  const b0 = { hien: boCham(boXep(bGoc.hien)), an: boCham(boXep(bGoc.an)) };
  /* DH: nhãn chặng chỉ là chữ — không vào menu "+n" (mục bấm không làm gì); nếu bị ẩn thì hiện thẳng ở hàng. */
  const b = { hien: [...b0.hien, ...b0.an.filter((x) => x.key === 'chang')], an: b0.an.filter((x) => x.key !== 'chang') };
  const bamBadge = (x: BadgeLop): (() => void) | null =>
    /* PR-S4F #4: cùng đích với hộp lớp ở Học viên & Lớp — số trên badge = số dòng. */
    /* AUDIT-1611 P1-07: ô của QL đếm việc của MỌI người ở lớp → đích = Công việc › Tất cả lọc lớp (cùng tập `soQuaHanLop`
       Công việc › Tất cả; GV giữ đích cũ (việc của mình). */
    x.key === 'qua-han' ? () => navigate(laQl ? `/cong-viec?nguoi=tat-ca&khung=tat-ca&loc=qua-han&lop=${data.id}` : `/hoc-vien?view=qua-han&classId=${data.id}`)
      : x.key === 'xep-lop' && data.viewer.coTheChuyenTiep ? () => onViec('chuyen-tiep')
      : x.key === 'cho-duyet' && session?.nav?.workApprove ? () => navigate(`/cong-viec?nhom=duyet&lop=${data.id}`)
      /* DH: "Thiếu GV …" / "Thiếu GVCN" → panel Phân công (chỉ ai sửa được phân công, người khác để chữ). PR-18 (K4-12): "Thiếu tuần đầu" (mục thiếu của LỚP)
         → Thông tin lớp, nơi sửa tuần bắt đầu — trước mở danh sách HV thiếu (rỗng với lớp 0 HV). */
      : x.key === 'thieu-gv' && (data.viewer.canAssign || data.viewer.canAssignSubject) ? () => onViec('phan-cong')
      : x.key === 'thieu-tt' && (data.viewer.canEditProgress || data.viewer.canEditSchedule) ? () => onViec('thong-tin')
      : null;
  /* Quản trị hoặc Quản lý của lớp gọi được đường này (403 với người khác) — nên chỉ hỏi khi có cờ. `coTheXoa` do máy chủ trả: lớp trống (OV-12a). */
  const hoiXk = !!data.viewer.coTheXoaKetThuc || !!data.viewer.coTheKetThucLop;
  /* N126 ⑳ (#66): tạo Case / vi phạm từ "+ Task" → bảng lớp (chip "Có Case", dòng Case) tải lại đúng đường của lớp này, không đánh thức trang khác. */
  const lamMoiBang = () => { for (const p of [`/classes/${data.id}/roster$`, `/classes/${data.id}/can-ho-tro$`, `/cases?classId=${data.id}&kemTam=1`]) invalidate(p); };
  const xk = useApi<TinhTrangXoaKetThuc>(hoiXk ? `/classes/${data.id}/xoa-ket-thuc` : null, [data.id, hoiXk]);
  /* PR-OV3a (M2 §1): nút cố định Nhập điểm · + Case · ⋯ — không đổi chỗ theo chặng. ⋯ gom Lớp → Lộ trình → Công cụ → (kẻ) kết thúc, cùng thứ tự hai loại lớp. */
  const mucLop = menuHoSoLop({
    thuong, lienTuc: !!data.lienTuc, chuongTrinh: data.programme?.code ?? null, soHocVien: s?.studentCount ?? 0,
    canEditProgress: data.viewer.canEditProgress, canEditSchedule: !!data.viewer.canEditSchedule, canAssign: data.viewer.canAssign, canAssignSubject: !!data.viewer.canAssignSubject,
    canAddStudents: data.viewer.canAddStudents, coTheSuaHocVien: !!data.viewer.coTheSuaHocVien, coTheSuaCaLop: !!data.viewer.coTheSuaCaLop, coTheChuyenTiep: data.viewer.coTheChuyenTiep,
    /* PR-XUAT (Q8): GVCN của lớp hoặc người xếp lịch (Quản lý) — máy chủ xuất vẫn kiểm lại phạm vi. */
    coTheXuatExcel: !!session?.nav?.xuatMt && (data.viewer.isCoreTeacher || data.viewer.canPlanWeek),
    coTheMoLaiLop: !!data.viewer.coTheMoLaiLop, coTheXoa: !!xk.data?.coTheXoa, coTheKetThuc: !!xk.data && xk.data.coDuLieu && !xk.data.daKetThuc,
    coTheXemLichSu: true,
  });
  const menu: MucMenu[] = mucLop.flatMap((m, i) => {
    const truoc = mucLop[i - 1];
    const dau = m.nhom && m.nhom !== truoc?.nhom ? [{ key: `nhom-${m.nhom}`, nhan: t(m.nhom), tieuDe: true, keTruoc: false, onChon: () => undefined }] : [];
    const muc = { key: m.key, nhan: m.nhan, keTruoc: !m.nhom && !!truoc?.nhom, nguyHiem: m.key === 'xoa-lop', onChon: () => onViec(m.key) };
    /* Góp ý hàng tuần gỡ 24/10 — giữ đường xem dữ liệu cũ ngay dưới Lịch sử (cùng nhóm Công cụ), chỉ khi lớp có góp ý (PTA Plan 25/10). */
    return m.key === 'lich-su' && data.coGopY ? [...dau, muc, { key: 'lich-su-gop-y', nhan: t('Lịch sử góp ý tuần'), onChon: () => onViec('lich-su-gop-y') }] : [...dau, muc];
  });

  /* V8-HSL (mockup v8 `ho-so-lop.html`, chủ SP duyệt 29/10): đầu trang 4 hàng ~170 px — ① ‹ nguồn · trước / sau ② mã lớp + chương trình · HV · tuần ·
     khai giảng | Nhập điểm · + Case · ⋯ ③ GVCN + GV bộ môn một dòng 13 px ④ số (Lượt gần nhất · Đạt ⓘ · SOS chip mức + số HV ngoài chip) | badge đổi
     trang "›" ⑤ Việc của tôi. GIỮ mọi nút / badge / đích (bảng thao tác `thiet-ke/v8/ho-so-lop-ghi-chu.md`). */
  /* P1 rà 11/11 G4-23: một badge ẩn thì hiện thẳng ("+1 việc" mở ra "15 việc quá hạn" là sai đơn vị); nhiều badge ẩn → chip "+n". */
  const bConLai = b.an.length === 1 ? { hien: [...b.hien, ...b.an], an: [] as typeof b.an } : b;
  const nhom = nhomGiaoVienBoMon(data.skills.map((x) => x.skill), data.skillTeachers, data.programme?.code ?? null);
  /* HSL-GON (M1, M4): viên chương trình · HV · tuần chữ 500 mờ (không số đậm trong viên); "khai giảng" không thành viên — rê chuột viên tuần (`title`). */
  /* PR-02 (K4-15): lớp đã kết thúc — mốc khai giảng bằng mã tuần (CLAUDE.md: thời gian ưu tiên mã tuần), như dải "Lớp đã kết thúc W…". */
  const khaiGiang = data.startDate ? t('khai giảng {ngay}', { ngay: data.status === 'finished' ? tuanLich(data.startDate, homNay) : ngay(data.startDate) }) : undefined;
  const meta: ReactNode[] = [
    dich(data.programme?.name ?? data.kind),
    t('{n} HV', { n: s?.studentCount ?? 0 }),
    /* Lớp đã kết thúc: không đếm tuần (tuần học tính tới hôm nay → "tuần 42/8"); dải "Lớp đã kết thúc W…" bên dưới đã nói mốc. */
    s?.currentWeek && data.status !== 'finished' ? <span title={khaiGiang}>{t('tuần {n}', { n: '' }).trim()} <span className="tabular-nums">{s.currentWeek}{s.totalWeeks ?? s.soTuan ? `/${s.totalWeeks ?? s.soTuan}` : ''}</span></span>
      : khaiGiang ?? null,
  ].filter(Boolean);
  const nutBadge = (x: BadgeLop) => {
    const bam = bamBadge(x);
    /* MOCKUP-1111 màn 1: "n việc quá hạn của lớp" — phạm vi lớp, khỏi lẫn với "Việc của tôi · n" ngay dưới. */
    return <ChipBadgeLop key={x.key} x={x} nhan={x.key === 'qua-han' ? t('Quá hạn của lớp · {n} việc', { n: x.so ?? 0 }) : undefined} onClick={bam ?? undefined} />;
  };

  /* GV một dòng gộp theo người — GVCN dạy luôn kỹ năng thì một nhãn "GVCN · L R" (khung v75). */
  const nhomGon: NhomGiaoVien[] = (() => {
    const ds = nhom.map((g) => ({ ...g, nhan: g.nhan.replace(/ · /g, ' ') }));
    if (!gvcn) return ds;
    const cung = ds.find((g) => g.id === gvcn.id);
    const dau: NhomGiaoVien = cung ? { ...cung, nhan: `${t('GVCN')} · ${cung.nhan}`, title: `${t('Giáo viên chủ nhiệm')} · ${cung.title}` }
      : { nhan: t('GVCN'), title: t('Giáo viên chủ nhiệm'), id: gvcn.id, ten: gvcn.name, kyNang: [] };
    return [dau, ...ds.filter((g) => g !== cung)];
  })();
  const nhomDu: NhomGiaoVien[] = [...(gvcn ? [{ nhan: t('GVCN'), title: t('Giáo viên chủ nhiệm'), id: gvcn.id, ten: gvcn.name, kyNang: [] }] : []), ...nhom];
  const loaiTask: LoaiTask[] = data.status === 'finished' ? [] : [...(data.viewer.canReportCase ? ['case' as const] : []), ...(data.viewer.canRecordViolation ? ['vi-pham' as const, 'tinh-hinh' as const] : [])];
  const coYThuc = xemYThucTheoVai(session?.roles) && data.status !== 'finished';
  const coSo = !!tomTat && (!!tomTat.luot || !!tomTat.dat || tomTat.sos.length > 0 || (data.isFastTrack && !!tomTat.ke)) || (coYThuc && data.soHvCoBac > 0);
  /* Khung v75: nằm trong thẻ của lớp, dưới một vạch. */
  const thieuDiem = data.viewer.coThieuDiem && <DongThieuDiem classId={data.id} ft={data.isFastTrack} />;
  const coBadge = bConLai.hien.length > 0 || bConLai.an.length > 0;

  const chipBadge = coBadge && (
            <span className="flex flex-wrap items-center gap-1.5 max-sm:order-2">
              {bConLai.hien.map(nutBadge)}
              {bConLai.an.length > 0 && (
                <MenuDong kieu="chip" bieuTuong={`+${bConLai.an.length}`} nhan={t('{n} việc khác của lớp', { n: bConLai.an.length })}
                  muc={bConLai.an.map((x) => { const bam = bamBadge(x); return { key: x.key, nhan: x.nhan, tieuDe: !bam, onChon: bam ?? (() => undefined) }; })} />
              )}
            </span>
  );

  return (
    /* Khung v75 màn 8 (N506): ① ‹ nguồn · mã lớp · ‹ n/N › · chương trình · HV · tuần │ Chấm Test · + Task · ⋯ ② một thẻ cùng dáng đầu Hồ sơ HV: người
       (GVCN, GV, BPXL — N585 ⑥), bốn số, dòng Thiếu điểm; rồi dải lớp chuyển. Không mất nút / số / đích nào. */
    <header className="flex flex-col gap-2 pb-1">
      {/* PR-DH (Q-0310-4): Quay lại + Lớp trước/sau theo danh sách vừa mở; mở thẳng bằng link thì theo các lớp cùng khung ở Học viên & Lớp. */}
      <ThanhTruocSau loai="lop" id={data.id} cha={trangCha('lop')} ten={t('Hồ sơ lớp {lop}', { lop: data.code })}
        chiTiet={CHE_DO_NHAN[sp.get('che-do') as CheDoHocVien] ?? (sp.get('tab') === 'bao-cao-ph' && data.baoCaoPh ? dich(data.baoCaoPh.tab) : TAB_HO_SO_LOP_NHAN[sp.get('tab') as TabHoSoLop])}
        duong={(cid) => duongLopKe(cid, sp)}
        dsDuPhong={async () => {
          const r = await api.get<{ rows: { id: number; scoringMode: string | null }[] }>('/hoc-vien-lop/ids');   // PR-TD2-b: không tải cả trang
          return { ids: r.rows.filter((c) => khungCua(c.scoringMode) === (thuong ? 'thuong' : 'ft')).map((c) => c.id), nhan: thuong ? t('Lớp thường') : 'Fast Track' };
        }}
        giua={
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 max-sm:order-2 max-sm:basis-full">
            <h1 className="m-0 whitespace-nowrap text-[20px] font-bold leading-[1.3] text-slate-100 sm:ml-1">{data.code}</h1>
          </span>}
        phai={<>
          <span className="whitespace-nowrap text-sm tabular-nums text-dim max-sm:order-2 max-sm:basis-full">{meta.map((m, i) => <Fragment key={i}>{i > 0 && ' · '}{m}</Fragment>)}</span>
          {chipBadge}
          <div className="ml-auto flex items-center gap-2 [[role=group]+&]:ml-0 max-sm:order-3 max-sm:ml-0 max-sm:w-full max-sm:[&>button:not([aria-haspopup])]:flex-1">
            {data.viewer.canEnterScores && !(data.khongCoTest && !data.coBai) && (data.status !== 'finished' || data.viewer.coTheSuaDiemKetThuc) && (data.isFastTrack
              /* PTA 26/12 (câu ①): Fast Track nhập cả đợt ở trang Test, đúng lớp, đúng tuần còn phải chấm. Lớp đã kết thúc không còn ở đó → bảng Mock Test, sửa tại ô. */
              ? <Link className={`${NUT_DAU_HO_SO} no-underline`} to={data.status === 'finished' ? '?tab=hoc-vien&che-do=mock-test' : duongLichTest({ classId: data.id, periodId: tomTat?.tuanCham })}>{t('Chấm Test')}</Link>
              : <button type="button" className={NUT_DAU_HO_SO} onClick={() => moLuoiDiemLop(data.id)}>{t('Nhập điểm')}</button>)}
            {/* GD-6 (mockup ② K1, R2.2): "+ Task" (Case · Vi phạm · Tình hình học tập) thay "+ Case" — mục theo quyền, chọn em trong lớp
                từ `/roster` đã nạp ([XM-7], không request). N458: luôn có "Việc tuỳ chỉnh"; lớp đã kết thúc chỉ còn mục đó. */}
            {!data.viewer.khongTask && <NutTask noi="dau" lopId={data.id} maLop={data.code} muc={loaiTask} dsEm={tomTat?.emTask} onXong={lamMoiBang} />}
            {/* 375 (K8, R2.9): "+ Task" nút tròn nổi trên thanh tab dưới — như trang đầu ①. */}
            {!data.viewer.khongTask && <NutTask noi="noi" lopId={data.id} maLop={data.code} muc={loaiTask} dsEm={tomTat?.emTask} onXong={lamMoiBang} />}
            <MenuDong muc={menu} nhan={t('Thao tác khác')} lopNut={NUT_BA_CHAM} />
          </div></>} />
      {data.status === 'finished' && (
        /* HL-10 (Q4): Quản lý của lớp vẫn sửa điểm (máy chủ `kiemLopKetThuc`) — "chỉ xem" chỉ cho người khác. */
        /* N71 (chủ SP 25/11): người xem còn việc ở lớp → nói rõ việc đó vẫn làm được (cột Công việc), phần khác chỉ xem. */
        <DaiChiXem>{t('Lớp đã kết thúc')}{data.finishedAt ? ` ${tuanLich(data.finishedAt, homNay)}` : ''}{data.viewer.coTheMoLaiLop ? ''
          : (viec.data?.dongToi ?? viec.data?.cuaToi ?? []).length ? ` — ${t('chỉ xem; việc còn của bạn vẫn làm được')}` : ` — ${t('chỉ xem')}`}</DaiChiXem>
      )}
      {xk.data?.hen && <DaiHenKetThuc classId={data.id} conCho={xk.data.hen.conCho} />}

      <DongChoDoi cho={data.phanCongCho ?? []} ct={data.programme?.code ?? null} homNay={homNay} />
      <section className="card hs-dau" aria-label={t('Thông tin lớp')}>
        <DongNguoi gon={nhomGon} du={nhomDu}
          onDoi={onDoiGv && (data.viewer.canAssign || data.viewer.canAssignSubject) ? onDoiGv : undefined} doiGvcn={!!data.viewer.canAssign}>
          {data.status !== 'finished' && (session?.roles?.includes('scheduler') || data.viewer.canGanXepLich
            ? <XepLichDau classId={data.id} code={data.code} />
            : data.bpxl !== undefined && <KhungBpxl><span className="nv"><u>CVXL</u><b className={data.bpxl ? undefined : 'trong'}>{data.bpxl ?? t('Chưa ai nhận')}</b></span></KhungBpxl>)}
        </DongNguoi>
        {coSo && (
          <dl className="lop-so" aria-label={t('Số của lớp')}>
            {tomTat?.luot && <div><dt>{t('Lượt mới nhất')}</dt><dd><b>{tomTat.luot}</b></dd></div>}
            {tomTat?.dat && (
              <div>
                <dt title={t('HV đạt kỳ vọng ở lượt gần nhất đã đủ điểm của từng HV / số HV có lượt đủ điểm. Cùng kết luận với cột Kết quả.')}>{data.isFastTrack ? 'Mock Test' : tomTat.dat.nhan}</dt>
                <dd><OSo giaTri={tomTat.dat.tong} nhan={`${tomTat.dat.so}/${tomTat.dat.tong}`} dong={tomTat.dat.dong} khoa={`lop-${data.id}-dat`} tieuDe={`${tomTat.dat.nhan} · ${data.code}`} /> {data.isFastTrack ? t('đạt kỳ vọng') : t('{n} HV', { n: '' }).trim()}</dd>
              </div>
            )}
            {tomTat && (tomTat.dat || tomTat.sos.length > 0) && (
              <div>
                <dt>SOS</dt>
                <dd><OSo giaTri={tomTat.sosDong.length} dong={tomTat.sosDong} khoa={`lop-${data.id}-sos`} tieuDe={`SOS · ${data.code}`} /> {t('{n} HV', { n: '' }).trim()}
                  <DemMuc dem={Object.fromEntries(tomTat.sos)} />
                </dd>
              </div>
            )}
            {data.isFastTrack && tomTat?.ke && <div><dt>{t('Mock Test kế')}</dt><dd><b>{tomTat.ke.ten}</b> {tomTat.ke.tuan}</dd></div>}
            {coYThuc && (
              <div>
                <dt>{t('Ý thức')}</dt>
                <dd><Link to={`/hoc-vien/lop/${data.id}?tab=y-thuc`}><b>{data.soHvCoBac}</b> {t('HV có bậc')}{data.canhBaoYThuc > 0 && <span className="font-semibold text-soon">{t('{n} cần xử lý', { n: data.canhBaoYThuc })}</span>}</Link></dd>
              </div>
            )}
          </dl>
        )}
        {thieuDiem}
      </section>
      <DaiLopChuyen dai={oCuoiKhoa && data.dai ? { ...data.dai, loTrinh: null } : data.dai} homNay={homNay} onChuyenTiep={() => onViec('chuyen-tiep')} onBanGiao={onBanGiao} onBanGiaoGv={onBanGiaoGv} />
    </header>
  );
}

/** Lớp trước / lớp sau: giữ tab, cách xem, tuần đang xem; bộ lọc và panel là của lớp cũ thì bỏ. Lớp kế không có cách xem đó thì tự về Tổng hợp. */
export const duongLopKe = (id: number, sp: URLSearchParams): string => {
  const giu = new URLSearchParams(['tab', 'che-do', 'tuan'].flatMap((k) => (sp.get(k) ? [[k, sp.get(k)!]] : [])));
  return `/hoc-vien/lop/${id}${giu.size ? `?${giu}` : ''}`;
};

/** 40a-1 (N484, khung v75 `.b-thieu`): "Thiếu điểm 6 HV · MT3 · 4 HV › …". Fast Track (42b): bấm thì mở bảng Mock Test, lọc đúng đợt; lớp thường: sang trang
 *  Test đúng lớp, đúng tuần. Đủ điểm thì không vẽ. */
export function DongThieuDiem({ classId, ft }: { classId: number; ft: boolean }) {
  const duong = `/cham/thieu-diem?classId=${classId}&tvv=all`;   // cả lớp, kể cả khi người xem còn là TVV
  const { data } = useApi<ThieuDiem>(duong);
  /* Lưu điểm ngay ở hồ sơ Lớp vô hiệu `/my-work` → số ở đây theo cùng nhịp gộp. */
  useEffect(() => onInvalidate((x) => { if (x === '/my-work') invalidateGop(duong); }), [duong]);
  const [sp] = useSearchParams();
  const x = data && tomTatThieuLop(data.ds, data.tuanNay);
  if (!x?.hv) return null;
  const loc = sp.get('che-do') === 'mock-test' ? sp.get('loc') : null;
  const denLoc = (k: string) => ({ to: `/hoc-vien/lop/${classId}?che-do=mock-test&loc=${k}`, replace: true, 'aria-current': loc === k ? 'true' as const : undefined });
  return (
    <p className="hsl-thieu">
      {ft ? <Link {...denLoc('thieu')} className="tong">{t('Thiếu điểm')} <b>{t('{n} HV', { n: x.hv })}</b></Link>
        : <span className="text-soon">{t('Thiếu điểm')} <b>{t('{n} HV', { n: x.hv })}</b></span>}
      {x.chuyen > 0 && <span className="text-dim">{x.chuyen === x.hv ? t('đã chuyển lớp') : t('{n} HV đã chuyển lớp', { n: x.chuyen })}</span>}
      {/* Đợt 61: MT thêm (MT4.1) không ở Hồ sơ Lớp (Đợt 44) nên không lọc được ở bảng Mock Test: sang trang Test như lớp thường. */}
      {x.dot.map((d) => <Link key={d.dot} {...(ft && !d.dot.includes('.') ? denLoc(`thieu-${/\d+/.exec(d.dot)?.[0] ?? ''}`) : { to: duongLichTest({ classId, periodId: d.periodId }), className: 'di-trang' })}>{dichTenBai(d.dot)}{(x.dot.length > 1 || d.hv !== x.hv) && ` · ${t('{n} HV', { n: d.hv })}`} ›</Link>)}
      {x.tu2 > 0 && <span className="text-dim">{ft ? t('{n} HV thiếu từ 2 MT', { n: x.tu2 }) : t('{n} HV thiếu từ 2 đợt', { n: x.tu2 })}</span>}
    </p>
  );
}

/** U03 (mockup `.fact`): ô nhãn 12 mờ trên – giá trị 15/600 dưới, vạch ngăn trái 1 px (ô đầu không vạch) — hàng GV. */
const FACT = 'flex min-w-0 flex-col gap-0.5 whitespace-nowrap border-l px-[18px] py-0.5 first:border-l-0 first:pl-0 max-sm:px-3';

type LuotXet = KetQuaVao & { progressTruoc?: KetQuaVao & Pick<RosterRow, 'diemHv'> };
/**
 * SỐ ĐẦU TRANG (khu b): Lượt gần nhất = lượt của lớp có tuần thi gần nhất đã tới (không lượt lịch sử) · Đạt = em đạt kỳ vọng ở LƯỢT GẦN NHẤT ĐÃ
 * ĐỦ ĐIỂM CỦA TỪNG EM (P8 — không lấy một MT chung của lớp; cùng một MT thì nhãn "Đạt MT2") · SOS theo mức (`sosLevel` của bảng lớp). Dùng lại
 * hai đường tab Học viên đã tải trước (`/roster`, `/diem-theo-luot`) — không thêm lời gọi.
 */
export function useTomTatLop(data: HoSoLop, homNay: string | null) {
  const roster = useApi<RosterRow[]>(`/classes/${data.id}/roster`, [data.id]);
  const ds = useApi<DanhSachLuot>(data.viewer.coTheXemDiem && !data.isFastTrack ? duongDiemTheoLuot(data.id) : null, [data.id]);   // lớp FT: bảng Mock Test nói rồi, không gọi (42b)
  if (!roster.data) return null;
  const em = roster.data.filter((r) => r.status === 'active' && !r.archived);
  const sos = ([1, 2, 3] as const).map((m) => [m, em.filter((r) => (r.sosLevel ?? 0) === m || (m === 3 && (r.sosLevel ?? 0) > 3)).length] as [number, number]).filter(([, n]) => n > 0);
  /* GD-4 e: dòng panel ô số "Đạt" / "SOS" dựng từ roster đã nạp (không request) — tên em link hồ sơ, dòng phụ lượt / mức. */
  /* SUA-2211-B (chủ SP 22/11 ý 8 "Panel 'Đạt MT' vẫn chỉ hiện tên…"): mỗi dòng mang điểm lượt gần nhất (`diemHv` của roster — L R W S ✓/✗ · Overall / KV),
     Target ở dòng phụ, chip SOS — cùng dữ liệu đã nạp, 0 request. */
  const dong = (r: RosterRow, sub: string, ketQua?: 'dat' | 'chua'): DongSoLieu => ({
    id: r.id, title: r.fullName, href: duongHoSoHocVien(r.id), em: { id: r.id, ten: r.fullName }, ketQua, diemHv: r.diemHv ?? null,
    sub: [r.cycle?.target != null ? `Target ${fmtBand(r.cycle.target)}` : null, sub].filter(Boolean).join(' · '),
    sos: (r.sosLevel ?? 0) > 0 ? { muc: Math.min(r.sosLevel ?? 0, 3), tam: r.provisional } : null,
  });
  const sosDong = em.filter((r) => (r.sosLevel ?? 0) > 0).sort((a, b) => (b.sosLevel ?? 0) - (a.sosLevel ?? 0)).map((r) => dong(r, ''));
  /* Kết luận máy chủ (`standing` → `ketQuaGanNhat`, cùng ô Kết quả của bảng): mẫu = em có lượt đủ điểm, đạt = `dat`. N613: Final chấm dở thì HV vẫn tính theo Progress Test. */
  const moiEm = em.map((r) => { const s = (r as { standing?: LuotXet | null }).standing; return s?.progressTruoc ? [{ ...r, diemHv: s.progressTruoc.diemHv }, s.progressTruoc] as const : [r, s] as const; }).filter((x): x is readonly [RosterRow, KetQuaVao] => !!x[1] && x[1].scored >= x[1].required && !!x[1].attemptLabel);
  const moi = moiEm.map(([, k]) => k);
  const nhanLuot = [...new Set(moi.map((k) => k.attemptLabel!))];
  const dat = moi.length && !data.khongCoTest ? {   // Đợt 50a: không xét đạt
    /* Rà 25/11 PR 2 (điểm 10): phạm vi = lượt gần nhất từng em (Phân tích: trong khoảng tuần; Tổng quan: 2 tuần vừa qua) — nhãn nói rõ. */
    nhan: nhanLuot.length === 1 ? t('Đạt {mt}', { mt: dich(nhanLuot[0]) }) : data.isFastTrack ? t('Đạt MT gần nhất') : t('Đạt Test gần nhất'), so: moi.filter((k) => ketQuaGanNhat(k).dat).length, tong: moi.length,
    dong: moiEm.map(([r, k]) => dong(r, r.diemHv ? '' : dich(k.attemptLabel!), ketQuaGanNhat(k).dat ? 'dat' : 'chua')),
  } : null;
  const homNayTuan = homNay ?? '9999';
  /* MT0-THEO-EM: `mt:0` = MT0 em mang từ lớp thường (thi ở lớp cũ) — không là lượt của lớp FT. N362 mục 13: MT0 của lớp thường (`thuong:mt0`) cũng bỏ qua; chỉ có MT0 thì không vẽ ô. */
  const l = (ds.data?.luot ?? []).filter((x) => !x.lichSu && x.ma !== 'mt:0' && x.ma !== 'thuong:mt0' && x.tuanStart && x.tuanStart <= homNayTuan).sort((a, b) => (b.tuanStart ?? '').localeCompare(a.tuanStart ?? ''))[0];
  /* GD-6 "+ Task": em đang học của lớp cho bước chọn em (dòng phụ = tình trạng, như chữ dưới tên ở bảng). */
  const emTask: EmLop[] = em.map((r) => ({ id: r.id, ten: r.fullName, lopId: data.id, lop: data.code, tvv: r.tvv ?? null,
    phu: data.khongCoTest ? (r.tvv ? `TVV ${r.tvv}` : undefined) : (r.sosLevel ?? 0) > 0 ? chuNhanSos(Math.min(r.sosLevel ?? 0, 3)) : r.sosLevel === 0 ? t('Đạt') : t('Chưa có kết quả'), dob: r.dob }));
  /* Mock Test kế của lớp = tuần gần nhất trong mốc kế của từng HV; cùng tuần nhiều MT thì MT đông HV nhất. */
  const ke = em.map((r) => r.next as { kindLabel: string; weekStart?: string | null } | null).filter((x) => !!x?.weekStart);
  const tuanKe = ke.map((x) => x!.weekStart!).sort()[0];
  const dem = new Map<string, number>();
  for (const x of ke) if (x!.weekStart === tuanKe) dem.set(x!.kindLabel, (dem.get(x!.kindLabel) ?? 0) + 1);
  return { sos, sosDong, emTask, dat, tuanCham: data.isFastTrack ? tuanChamLop(roster.data) : null,
    ke: tuanKe ? { ten: dich([...dem].sort((a, b) => b[1] - a[1])[0][0]), tuan: tuanLich(tuanKe, homNayTuan) } : null, luot: l ? `${dichTenBai(l.nhan)} · ${tuanLich(l.tuanStart!, homNayTuan)}` : null };
}

/** N585 ⑥ (khung v80): BPXL phụ trách đứng cuối hàng người, sau một vạch. */
const KhungBpxl = ({ children }: { children: ReactNode }) => <span className="xl"><span aria-hidden className="lop-vach" />{children}</span>;

/** VAI-1 (N77): BPXL (Nhận lớp / Bỏ nhận) và người gán hộ được (Head / GĐCN / Quản trị / lead BPXL — bấm tên đổi). Người khác chỉ đọc tên ở gói đầu trang (N585 ⑥). */
function XepLichDau({ classId, code }: { classId: number; code: string }) {
  const x = useApi<{ xepLich: NguoiXepLich; ganHo: boolean; ungVien?: { id: number; ten: string; chiNhanh: string }[] }>(`/classes/${classId}/xep-lich`);
  if (!x.data) return null;
  return <KhungBpxl><XepLichLop classId={classId} code={code} xepLich={x.data.xepLich} ganHo={x.data.ganHo} ungVien={x.data.ungVien} onDoi={() => x.reload()} /></KhungBpxl>;
}

/**
 * HÀNG NGƯỜI CỦA THẺ ĐẦU LỚP (khung v80, N585 ⑥: không còn danh sách TVV): GVCN · môn │ GV từng môn │ BPXL, tên GV là link hồ sơ GV; không đủ chỗ thì xuống dòng.
 * AUDIT-1611 B3-11 (thang G5 bậc 2): người đổi được phân công có nút mở bản đủ, nút "Đổi" cạnh từng người mở panel Phân công đang sửa đúng ô đó. GVCN chỉ đổi ô bộ môn.
 */
function DongNguoi({ gon, du, onDoi, doiGvcn, children }: { gon: NhomGiaoVien[]; du: NhomGiaoVien[]; onDoi?: (khoa: string) => void; doiGvcn?: boolean; children?: ReactNode }) {
  const [mo, setMo] = useState(false);
  return (
    <>
      {/* Đợt 63d: nút mở và "Xếp lịch" luôn ở hàng đầu; thiếu chỗ thì tên GV xuống dòng trong khối bên trái. */}
      <div className="flex items-baseline gap-x-[18px] max-sm:flex-wrap">
        <div className="hs-tt min-w-0">
          {gon.map((g, i) => (
            <span key={`${g.nhan}-${i}`} className="nv" title={g.title}><u>{g.nhan}</u><b>{g.id !== null ? <TenGiaoVien id={g.id} ten={g.ten} /> : <span className="text-soon">{g.ten}</span>}</b></span>
          ))}
        </div>
        {onDoi && gon.length > 0 && <MuiTenMo nho mo={mo} onMo={() => setMo((v) => !v)} nhan={t('Đổi giáo viên')} doc={t('Đổi giáo viên')} />}
        {children}
      </div>
      {mo && onDoi && (
        <div className="mt-2 flex flex-wrap gap-y-2 rounded-lg border px-3.5 py-2.5 text-[13px]" style={{ borderColor: 'var(--line)', background: 'var(--tang-con)' }}>
          {du.map((g, i) => (
            <span key={`${g.nhan}-${i}`} className={FACT} style={{ borderColor: 'var(--line)' }}>
              <abbr className="text-xs font-medium leading-[1.3] text-faint no-underline" title={g.title}>{g.nhan}</abbr>
              <span className="inline-flex items-center gap-2 text-sm font-semibold leading-[1.35] text-slate-100">
                {g.id !== null ? g.ten : <span className="text-soon">{g.ten}</span>}
                {(g.kyNang.length ? true : doiGvcn) && (
                  <button type="button" className="btn btn-sm min-h-[44px] px-2 text-xs sm:min-h-0" aria-label={t('Đổi giáo viên {nhan}', { nhan: g.nhan })}
                    onClick={() => onDoi(g.kyNang[0] ?? 'gvcn')}>{t('Đổi')}</button>
                )}
              </span>
            </span>
          ))}
        </div>
      )}
    </>
  );
}
