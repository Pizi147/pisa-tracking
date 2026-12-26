import { useRef, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useNavigate } from 'react-router-dom';
import { invalidate } from '../../lib/api.ts';
import { HopTinhHinh } from '../yThuc/TinhHinh.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import type { MucMenu } from '../../ui/MenuDong.tsx';
import {
  DUONG_TAB_TEST, khoaBai, nhanBai, vietMaLuot, type MaLuot, MUC_MENU_DONG_NHAN, duongHoSoHocVien, duongLoTrinhLop, mucQuanLyDong, mucMenuDongHocVien, type MucMenuDong, type ViecQuanLy,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { moLuoiDiemLop } from '../cham/moLuoiDiemLop.ts';
const SuaThongTinMotEm = lazyHop(() => import('../students/StudentManagePanel.tsx').then((x) => x.SuaThongTinMotEm));
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const ChuyenLopPanel = lazyHop(() => import('../students/ChuyenLopPanel.tsx').then((x) => x.ChuyenLopPanel));
const QuickReport = lazyHop(() => import('../cases/QuickReport.tsx').then((x) => x.QuickReport));
const XacNhanXuLyPanel = lazyHop(() => import('../yThuc/XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));
const RecordViolationPanel = lazyHop(() => import('../yThuc/RecordViolationPanel.tsx').then((x) => x.RecordViolationPanel));
const PanelSauThi = lazyHop(() => import('../congViec/PanelSauThi.tsx').then((x) => x.PanelSauThi));
const PanelViecNhap = lazyHop(() => import('../worklist/PanelViecNhap.tsx').then((x) => x.PanelViecNhap));
const PanelNhapDiemLop = lazyHop(() => import('../cham/PanelNhapDiemLop.tsx').then((x) => x.PanelNhapDiemLop));

/** GD-13a: mục thuộc nhóm "+ Task" của ⋯ dòng — tên như menu nút "+ Task" (chủ SP 14/11, lời 17). */
const LA_TASK = new Set<string>(['viec-rieng', 'case', 'vi-pham', 'tinh-hinh']);
const TEN_TASK: Partial<Record<string, string>> = { 'viec-rieng': t('Việc tuỳ chỉnh'), case: t('Case'), 'vi-pham': t('Vi phạm'), 'tinh-hinh': t('Tình hình học tập') };

/**
 * `coTheChuyenTiep` = `class.edit` ở lớp (Quản lý — ra quyết định chuyển lớp); người chỉ có `coTheSuaHocVien` (GVCN) thì Đề xuất chuyển lớp.
 * OV-10b: `theoVai` (TVV / CX / Admin) — ⋯ dòng là việc quản lý của vai (`mucQuanLyDong`, F14 cùng ⋯ hồ sơ HV) + Mở hồ sơ, theo `coTheSuaThongTin` /
 * `coTheSuaThem` của máy chủ; không có việc học thuật.
 */
export type QuyenDong = {
  coTheSuaHocVien: boolean; coTheBaoCase: boolean; coTheGhiViPham: boolean; coTheNhapDiem: boolean; coTheChuyenTiep?: boolean;
  /** BD-1: quyền "Xác nhận xử lý" (`discipline.manage`); không truyền = theo cờ dòng (`xuLyYThuc` đã theo người xem). */ coTheXuLyYThuc?: boolean;
  theoVai?: boolean; coTheSuaThongTin?: boolean; coTheSuaThem?: boolean;
  /** F14: `cycle.edit` (QL, Quản trị) — Quay lại học em đã kết thúc, Xoá học viên (như ⋯ hồ sơ HV). */ coTheSuaLoTrinh?: boolean;
  /** F14: Admin chi nhánh — Kết quả thi thật (như ⋯ hồ sơ HV). */ coTheNhapThiThat?: boolean;
  /** F14: GV có phân công ở lớp — Đề xuất sửa (như `laGvLopDangHoc` của hồ sơ; không theo quyền nhập điểm, Admin nhập hộ được). */ laGvLop?: boolean;
  /** N143: Chuyển lớp / Huỷ quyết định (`duocChuyenLop`: `class.edit` hoặc Admin chi nhánh) — không truyền = `coTheChuyenTiep`. */ coTheChuyenLop?: boolean;
  /** N143: Tạm dừng / Kết thúc học — `cycle.edit` hoặc Admin chi nhánh. */ coTheTamDung?: boolean;
};
/** `status` / `ft` chỉ cần cho ⋯ theo vai (Tạm dừng / Quay lại, Kết quả thi thật chỉ FT); `ft` không gửi = theo lớp của bảng. */
export type DongChoMenu = {
  id: number; ten: string; dangHoc: boolean; nhapDiem: { nhan: string; den: string; classId: number; luot: string | null } | null; status?: string; ft?: boolean;
  /** Danh sách nhiều lớp (Học viên & Lớp TVV / CX): lớp và quyền của chính dòng — không gửi thì theo bảng. */
  maLop?: string | null; suaThongTin?: boolean; suaThem?: boolean;
  /** P13: khoá KET / PET — ⋯ theo vai có "Kết quả thi thật". */
  kyThi?: boolean;
  /** OV-12e: em đang cần xử lý Ý thức (cờ `canhBaoYThuc` của dòng) — ⋯ có "Xác nhận xử lý". */
  xuLyYThuc?: boolean;
  /** HVL-TINH-HINH: TVV của em (khối "Gửi tới" của hộp Báo tình hình) — không gửi thì hộp ghi "TVV của em" theo máy chủ. */
  tvv?: string | null;
  /** Chủ SP 26/11: em Đã thi · chờ KQ mà người xem nhập được KQ thi thật — ⋯ có "Ghi KQ thi thật" (mở panel Sau thi có sẵn của lộ trình này). */
  ghiKqThi?: { cycleId: number } | null;
};

/** Lớp và quyền của dòng. Bảng một lớp truyền một lần cho hook; danh sách nhiều lớp (Học viên & Lớp) truyền theo từng dòng ở `mucCua`. */
export type LopCuaDong = {
  laLopThuong: boolean; quyen: QuyenDong;
  /** F14: lớp thường KET / PET — "Kết quả thi thật" như ⋯ hồ sơ HV (`cycle.kyThi`); dòng có `kyThi` riêng thì theo dòng. */
  kyThiLop?: boolean;
  /** Lớp của dòng — đích của "Lộ trình tiếp theo". */
  classId?: number | null;
  /** Mã lớp hiện ở đầu các ngăn mở từ dòng học viên (`Tên HV · MB FOU 12`). */
  maLop?: string | null;
};

/** "Nhập điểm MT3" / "Nhập điểm Giữa khoá" khi em còn kỹ năng người xem phải chấm; không có thì không có mục (g3-072). */
export function nhapDiemCua(
  classId: number, laLopThuong: boolean, timeline: readonly { kind: string; kindLabel: string; myPending: string[]; attemptNo?: number; tenBai?: string }[],
): DongChoMenu['nhapDiem'] {
  const lu = timeline.find((x) => x.myPending.length > 0);
  if (!lu) return null;
  /* HL-3: mọi "Nhập điểm" của lớp mở Điểm theo lớp (như nút đầu hồ sơ lớp), đúng lượt; route cũ `/nhap-diem`, `/bang-diem-thuong` chỉ còn chuyển hướng (UI-LICH-TUAN). */
  const ma: MaLuot | null = laLopThuong
    ? lu.kind === 'checkpoint' ? (lu.attemptNo ? { loai: 'cp', so: lu.attemptNo } : null)
      : lu.kind === 'progress' || lu.kind === 'final' || lu.kind === 'mt0' ? { loai: 'thuong', kind: lu.kind } : null
    : lu.kind === 'mock' && lu.attemptNo ? { loai: 'mt', so: lu.attemptNo } : null;
  return {
    nhan: t('Nhập điểm {dot}', { dot: lu.tenBai ?? (lu.kind === 'checkpoint' ? nhanBai(khoaBai(lu.kind, lu.attemptNo)) : dich(lu.kindLabel)) }),   // OV-6b2: "Checkpoint 2"
    /* `den` cho link "Việc tiếp theo" (đường cũ mở Lịch Test + panel lớp); ⋯ dòng mở panel Nhập điểm lớp tại chỗ (OV-15b) bằng `classId` + `luot`. */
    den: `${DUONG_TAB_TEST['diem-lop']}?lop=${classId}${ma ? `&luot=${encodeURIComponent(vietMaLuot(ma))}` : ''}`,
    classId, luot: ma ? vietMaLuot(ma) : null,
  };
}

/**
 * MENU ⋯ CUỐI DÒNG HỌC VIÊN (đặc tả §3.7, mockup 06 phương án A; bảng định vị §4) — dùng chung cho trang Học viên & Lớp và tab Học
 * viên của hồ sơ lớp. Mục nào hiện do `mucMenuDongHocVien` (shared) quyết; panel do hook này giữ, một panel một lúc (G-8).
 * "Lộ trình tiếp theo" (OV-3b): sang hồ sơ lớp › Lộ trình tiếp theo, mở sẵn hộp của em; "Chuyển lớp": `ChuyenLopPanel`.
 */
export function useThaoTacDongHocVien({ onDone, lopYThuc = null, ...bang }: LopCuaDong & {
  onDone: () => void;
  /** S5: lớp đang mở (hồ sơ lớp) — Ghi vi phạm / Xác nhận xử lý tự làm mới phần Ý thức của lớp này, không gọi `onDone` (cả lớp). */
  lopYThuc?: number | null;
}): { mucCua: (d: DongChoMenu, lop?: LopCuaDong) => MucMenu[]; panels: ReactNode; moCase: (id: number, ten: string) => void; moXuLy: (d: Pick<DongChoMenu, 'id' | 'ten' | 'maLop'>) => void } {
  const navigate = useNavigate();
  const [mo, setMo] = useState<{
    viec: 'viec-rieng' | 'case' | 'vi-pham' | 'xu-ly-y-thuc' | 'sua-thong-tin' | 'chuyen-lop' | 'de-xuat-chuyen-lop' | 'nhap-diem' | 'tinh-hinh' | 'ghi-kq-thi'; id: number; ten: string; quanLy?: ViecQuanLy; lop?: string | null;
    nhap?: { classId: number; luot: string | null };
    cycleId?: number;
    /** PR-F: "Lưu và xử lý" — vi phạm vừa ghi, tích sẵn ở form Xử lý. */ tick?: number[]; /** N384: `tick` đã tự vào lần này. */ vaoLan?: { id: number; nhan: string };
    /** Tình hình học tập: GV / QL báo TVV (`bao`) · TVV hỏi GVCN (`hoi`). */ th?: { hoi: boolean; tvv: string | null };
  } | null>(null);
  /* HVL-TINH-HINH: hộp Tình hình neo nút ⋯ vừa bấm (MenuDong trả focus về nút trước khi gọi `onChon`); 375 hộp là tấm dưới. */
  const neoTh = useRef<HTMLElement | null>(null);
  const { homNay } = useNgayNghiepVu();
  const moTinhHinh = (d: DongChoMenu, hoi: boolean) => { neoTh.current = document.activeElement as HTMLElement | null; setMo({ viec: 'tinh-hinh', id: d.id, ten: d.ten, lop: d.maLop, th: { hoi, tvv: d.tvv ?? null } }); };
  /* Ghi KQ thi thật: lưu xong KHÔNG tải lại danh sách ngay (em rời bộ lọc "Đã thi" sẽ kéo panel đi mất khi còn Chọn bước tiếp) — tải lại lúc đóng panel. */
  const daLamKq = useRef(false);
  const daDoi = (id: number) => { invalidate('/hoc-vien-lop'); invalidate(`/students/${id}`); onDone(); };
  /*
   * F14 (chủ SP 06/12): ⋯ dòng = việc HẰNG NGÀY (`mucMenuDongHocVien`: + Task Case · Vi phạm · Tình hình, Xác nhận xử lý, Nhập điểm, Ghi KQ thi thật) │ vạch │
   * việc QUẢN LÝ = đúng bộ ⋯ hồ sơ HV (`mucQuanLyDong` → `mucQuanLyHocVien`, mọi vai) — một nguồn, không hai danh sách. Mở tại chỗ; panel như hồ sơ.
   */
  const quanLyCua = (d: DongChoMenu, { quyen, laLopThuong, kyThiLop = false }: LopCuaDong) => mucQuanLyDong({
    suaHocVien: quyen.coTheSuaHocVien, chuyenTiep: !!quyen.coTheChuyenTiep, suaThongTin: d.suaThongTin ?? !!quyen.coTheSuaThongTin,
    suaThem: d.suaThem ?? !!quyen.coTheSuaThem, suaLoTrinh: !!quyen.coTheSuaLoTrinh, gvLop: !!quyen.laGvLop, nhapThiThat: !!quyen.coTheNhapThiThat,
    chuyenLop: quyen.coTheChuyenLop, tamDung: !!quyen.coTheTamDung,
  }, { status: d.status ?? (d.dangHoc ? 'active' : 'finished'), ft: d.ft ?? !laLopThuong, kyThi: d.kyThi ?? kyThiLop });
  const moQuanLy = (d: DongChoMenu, k: ViecQuanLy, classId?: number | null) => {
    if (k === 'chuyen-lop' || k === 'de-xuat-chuyen-lop') setMo({ viec: k, id: d.id, ten: d.ten, lop: d.maLop });
    else if (k === 'lo-trinh-tiep' && classId) navigate(duongLoTrinhLop(classId, d.id));
    else setMo({ viec: 'sua-thong-tin', id: d.id, ten: d.ten, quanLy: k, lop: d.maLop });   // panel hồ sơ (`StudentManagePanel` / Lịch MT) — đọc hồ sơ em khi mở
  };
  const mucCua = (d: DongChoMenu, lop: LopCuaDong = bang): MucMenu[] => {
    const { quyen } = lop;
    const ql = quanLyCua(d, lop);
    const dangHoc = d.dangHoc && (d.status ?? 'active') === 'active';
    /* Hằng ngày. TVV / CX / Admin (`theoVai`): "Hỏi tình hình học tập" + Ghi KQ thi thật (quyền như máy chủ `coTheGhi` ≈ cờ `suaThem` đã nạp, 0 câu đọc trước). */
    /* Chủ SP 26/11: "Ghi KQ thi thật" — em Đã thi · chờ KQ (máy chủ `choKq`). "Kết quả thi thật" (quản lý) mở cùng panel Sau thi — có thì không lặp. */
    const ghiKq = !!d.ghiKqThi && !ql.some((m) => m.key === 'outcome');
    const ngay: string[] = ['viec-rieng', ...(quyen.theoVai
      ? [...((d.suaThem ?? !!quyen.coTheSuaThem) && dangHoc ? ['tinh-hinh'] : []), ...(ghiKq ? ['ghi-kq-thi'] : [])]
      : mucMenuDongHocVien({
        dangHoc: d.dangHoc, coTheGhiViPham: quyen.coTheGhiViPham, coTheBaoCase: quyen.coTheBaoCase,
        coTheXuLyYThuc: (quyen.coTheXuLyYThuc ?? quyen.coTheGhiViPham) && !!d.xuLyYThuc, coTheNhapDiem: quyen.coTheNhapDiem && d.nhapDiem !== null,
        coTheGhiKqThi: ghiKq,
      }).flatMap((k): string[] => (k === 'vi-pham' && d.dangHoc ? [k, 'tinh-hinh'] : [k])))];   // HVL-TINH-HINH: GV / QL BÁO TVV — cùng quyền ghi vi phạm
    const hangNgay = ngay.flatMap((k, i): MucMenu[] => [
      /* GD-13a (mockup ⑥ K1, ⑤ H2): Case · Vi phạm · Tình hình dưới tiêu đề nhóm "+ Task"; mục sau nhóm kẻ vạch. N458: đầu nhóm "Việc tuỳ chỉnh", mọi vai. */
      ...(i === 0 ? [{ key: 'nhom-task', nhan: t('+ Task'), tieuDe: true, keTruoc: false, onChon: () => undefined }] : []),
      {
        key: k,
        nhan: k === 'nhap-diem' && d.nhapDiem ? d.nhapDiem.nhan : k === 'tinh-hinh' && quyen.theoVai ? t('Hỏi tình hình học tập') : TEN_TASK[k] ?? MUC_MENU_DONG_NHAN[k as MucMenuDong],
        keTruoc: i === 1 || (i > 1 && LA_TASK.has(ngay[i - 1]) && !LA_TASK.has(k)),   // N458: vạch dưới "Việc tuỳ chỉnh", vạch sau nhóm + Task
        onChon: () => {
          /* Nhập điểm: ở hồ sơ lớp cuộn tới lưới điểm (đúng lượt); trang khác (Học viên & Lớp) mở panel lớp tại chỗ (OV-15b). */
          if (k === 'ghi-kq-thi') { if (d.ghiKqThi) setMo({ viec: 'ghi-kq-thi', id: d.id, ten: d.ten, lop: d.maLop, cycleId: d.ghiKqThi.cycleId }); }
          else if (k === 'nhap-diem') { if (d.nhapDiem && !moLuoiDiemLop(d.nhapDiem.classId, { luot: d.nhapDiem.luot })) setMo({ viec: 'nhap-diem', id: d.id, ten: d.ten, lop: d.maLop, nhap: { classId: d.nhapDiem.classId, luot: d.nhapDiem.luot } }); }
          else if (k === 'tinh-hinh') moTinhHinh(d, !!quyen.theoVai);
          else setMo({ viec: k as 'viec-rieng' | 'case' | 'vi-pham' | 'xu-ly-y-thuc', id: d.id, ten: d.ten, lop: d.maLop });
        },
      },
    ]);
    /* Quản lý: thứ tự + vạch của hồ sơ (`keTruoc` 'dam' / 'do' trước Xoá); mục đầu kẻ vạch thường khi trên có việc hằng ngày. */
    const quanLy = ql.map((m, i): MucMenu => ({
      key: m.key, nhan: m.nhan, nguyHiem: m.nguyHiem, keTruoc: i === 0 ? hangNgay.length > 0 : m.keTruoc, onChon: () => moQuanLy(d, m.key, lop.classId),
    }));
    /* TVV / CX / Admin (OV-10b): lối "Mở hồ sơ" cuối (vai này không có tên em là liên kết ở mọi bảng). */
    return [...hangNgay, ...quanLy, ...(quyen.theoVai ? [{ key: 'ho-so', nhan: t('Mở hồ sơ'), keTruoc: true, onChon: () => navigate(duongHoSoHocVien(d.id)) }] : [])];
  };

  const xong = () => { setMo(null); onDone(); };
  const maLop = mo?.lop ?? bang.maLop;   // Đợt 10 việc 8: mã lớp LÚC BẤM — danh sách nhiều lớp tải lại, HV sang lớp khác thì panel vẫn đứng yên
  const panels = (
    <>
      {mo?.viec === 'viec-rieng' && <PanelViecNhap key={mo.id} onDong={() => setMo(null)} onDone={() => invalidate('/my-work')} lienQuan={[{ id: mo.id, ten: mo.ten }]} />}
      <QuickReport open={mo?.viec === 'case'} onClose={() => setMo(null)}
        studentId={mo?.id ?? 0} studentName={mo?.ten} lop={maLop} onDone={xong} />
      <RecordViolationPanel open={mo?.viec === 'vi-pham'} onClose={() => setMo(null)}
        studentId={mo?.id ?? 0} studentName={mo?.ten} lop={maLop} classId={lopYThuc} onDone={lopYThuc ? undefined : onDone}
        onXuLy={({ studentId, ids, vaoLan }) => setMo({ viec: 'xu-ly-y-thuc', id: studentId, ten: mo?.ten ?? '', lop: mo?.lop, tick: ids, vaoLan })} />
      {/* OV-12e (mockup v3 §8): ⋯ → Xác nhận xử lý mở panel ngay trên trang; ✕ / Esc về đúng dòng. */}
      {mo?.viec === 'xu-ly-y-thuc' && <XacNhanXuLyPanel studentId={mo.id} tickThem={mo.tick} vuaGhi={!!mo.tick} vaoLan={mo.vaoLan} lop={maLop} classId={lopYThuc} onClose={() => setMo(null)} onDone={lopYThuc ? undefined : onDone} />}
      <ChuyenLopPanel open={mo?.viec === 'chuyen-lop' || mo?.viec === 'de-xuat-chuyen-lop'} cheDo={mo?.viec === 'de-xuat-chuyen-lop' ? 'de-xuat' : 'lenh'} onClose={() => setMo(null)}
        studentId={mo?.id ?? 0} studentName={mo?.ten} lop={maLop} onDone={xong} />
      {mo?.viec === 'nhap-diem' && mo.nhap && (
        <PanelNhapDiemLop classId={mo.nhap.classId} classCode={maLop} luot={mo.nhap.luot} onDong={xong} />
      )}
      {/* HVL-TINH-HINH: DÙNG LẠI hộp Tình hình học tập (prTinhHinh, như "+ Task" hồ sơ HV) — em điền sẵn; gửi xong toast Hoàn tác, Đóng về đúng nút ⋯. */}
      {mo?.viec === 'tinh-hinh' && mo.th && (
        <HopTinhHinh neo={neoTh} homNay={homNay} onDong={() => setMo(null)} onXong={() => { invalidate('/my-work'); onDone(); }}
          che={mo.th.hoi ? { loai: 'hoi', em: { id: mo.id, ten: mo.ten }, gvcn: null } : { loai: 'bao', em: [{ id: mo.id, ten: mo.ten, tvv: mo.th.tvv }] }} />
      )}
      {mo?.viec === 'ghi-kq-thi' && mo.cycleId && (
        <PanelSauThi key={mo.cycleId} cycleId={mo.cycleId} em={{ id: mo.id, ten: mo.ten }} lop={maLop ?? null} onTiep={null}
          onDaLam={() => { daLamKq.current = true; }}
          onDong={() => { setMo(null); if (daLamKq.current) { daLamKq.current = false; daDoi(mo.id); } }} />
      )}
      {mo?.viec === 'sua-thong-tin' && <SuaThongTinMotEm viec={mo.quanLy} studentId={mo.id} studentName={mo.ten} lop={maLop} onClose={() => setMo(null)} onDone={(hep) => (hep === true ? setMo(null) : xong())} />}
    </>
  );
  /* U03: "+ Case" ở tóm tắt kỹ năng (kỹ năng chưa có Case) — cùng panel + Case của ⋯ dòng. */
  return { mucCua, panels, moCase: (id, ten) => setMo({ viec: 'case', id, ten }), moXuLy: (d) => setMo({ viec: 'xu-ly-y-thuc', id: d.id, ten: d.ten, lop: d.maLop }) };
}
