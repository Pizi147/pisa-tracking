import { useEffect, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, Navigate } from 'react-router-dom';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Khoi, KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { thongTinEmCua } from './thongTinEm.ts';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { ChonNgayGan } from '../../ui/ChonNgay.tsx';
import {
  NHAN_VIEC_QUAN_LY, mucQuanLyHocVien, coTheTamDungKetThuc, type LopHocQuyen, type ViecQuanLy, dsLoi, docEmail,
  cauMtSeDoi, tuanLich, GIAI_THICH_KCK, chuTargetKck, tachKck, roundToHalf, bandWriting, type NguoiChon, duongLoTrinhLop,
  HIEN_PH, LIEN_HE_TOI_DA, NHAN_LIEN_HE, QUAN_HE_GOI_Y, TRUONG_LIEN_HE, docSoDienThoai, type LienHe, docTargetKyThi, type KyThi, ROUTE_KHAC, ROUTE_LO_TRINH_MOI, quyCheBoSungHoSo, duongHoSoHocVien,
} from '@shared/domain/index.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { hoanTacHangLoat } from './hangLoatEm.ts';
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

export function StudentManagePanel({ viec, onClose, student, lop, cycle, attempts, onDone, soViPhamMo = 0, quyen, lopHoc, onDeXuatSua, onDoiViec, tiep }: {
  /** Việc đang mở; `null` = không mở gì. `lo-trinh` do nơi gọi mở (StudentPlanPanel), không qua đây. */
  viec: ViecQuanLy | null; onClose: () => void;
  student: ThongTinEm;
  /** Mã lớp hiện ở đầu ngăn. */
  lop?: string | null;
  cycle: any | null;
  attempts: any[];
  onDone: () => void;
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
  const xong = () => { onDone(); onClose(); };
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
    case 'info': return <ThongTinPanel {...chung} student={student} cycle={cycle} attempts={attempts} quyen={quyen} onDeXuatSua={onDeXuatSua} tiep={tiep} />;
    case 'lich-su-sua': return <LichSuThayDoi loai="hv" id={student.id} dong2={[student.name, lop]} onClose={onClose} />;
    case 'xoa-hoc-vien': return <XoaHocVienPanel studentId={student.id} studentName={student.name} lop={lop} onClose={onClose} />;
    case 'de-xuat-sua': return (
      <DeXuatSuaPanel studentId={student.id} studentName={student.name} lop={lop} onClose={onClose} boLoTrinh={!!cycle?.coTheDoiLoTrinh}
        hienTai={{ target: cycle?.target ?? null, khongCamKet: !!cycle?.khongCamKet, route: cycle?.route ?? null, kyThi: cycle?.kyThi ?? null }} />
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
 * `canEdit` = `student.edit` (QL, GVCN) · `coTheSuaThongTin` = thêm Admin / TVV / CX · `canEditCycle` = Target sửa thẳng (QL) ·
 * `coTheSuaThem` = OV-8b TVV / CX: Target sửa thẳng + Ghi chú.
 */
export type QuyenSua = { canEdit: boolean; coTheSuaThongTin?: boolean; canEditCycle?: boolean; coTheDeXuatSua?: boolean; coTheSuaThem?: boolean;
  /** QUYEN-CN: ô tích KCK — máy chủ tính theo vai ở chi nhánh em (`duocDoiKck`). */
  doiKck?: boolean;
  /** OV-10b: ô Liên hệ — QL, Quản trị, TVV, CX, Admin; GV không thấy (chủ SP 13/10). */
  nhapLienHe?: boolean;
  /** [XM-C1] ô Tuần bắt đầu — máy chủ `duocDoiMon`: QL, Quản trị, GVCN, TVV chi nhánh em. */
  doiTuanBatDau?: boolean };

/**
 * SỬA THÔNG TIN MỘT EM TỪ DÒNG BẢNG (PR-OV2b — ⋯ dòng ở hồ sơ lớp / Học viên & Lớp): nạp hồ sơ em rồi mở đúng panel của ⋯ hồ sơ HV.
 * OV-10b: `viec` — ⋯ dòng của TVV / CX mở cả Tạm dừng / Thôi học · Quay lại học · Kết quả thi thật (cùng panel, cùng quyền của hồ sơ).
 */
export function SuaThongTinMotEm({ viec = 'info', studentId, studentName, lop, onClose, onDone, tiep }: {
  viec?: ViecQuanLy; studentId: number; studentName: string; lop?: string | null; onClose: () => void; onDone: () => void; tiep?: TiepEm;
}) {
  const { data, error, reload } = useApi<any>(`/students/${studentId}`, [studentId]);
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
    <StudentManagePanel viec={deXuat ? 'de-xuat-sua' : sangInfo ? 'info' : viec} onClose={onClose} lop={lop} cycle={data.cycle} attempts={data.attempts ?? []} onDone={onDone}
      student={thongTinEmCua(data)} quyen={data.viewer} lopHoc={data.lopHoc ?? null} soViPhamMo={data.dauHoSo?.soViPhamMo ?? 0}
      onDeXuatSua={() => setDeXuat(true)} tiep={tiep} />
  );
}

// ==================================================================== các panel

type ChungViec = { studentId: number; studentName: string; lop?: string | null; onClose: () => void; onDone: () => void };

type LopDich = { id: number; code: string; ft: boolean; ma: string | null; route: string | null; tenChuongTrinh: string | null; tuan: string | null; gvcn: string | null; siSo?: number };
type DuLieuHocLai = { conHoc?: boolean; lopCu: { id: number; code: string; daKetThuc: boolean; ft: boolean } | null; loTrinh: { chayTiep: boolean; ten: string | null; target: string }; chiNhanh: { id: number; name: string }[]; lop: LopDich[] };

/**
 * HỌC LẠI (PR-LUI-b, chủ sản phẩm 06/10) — đường lui của Kết thúc học, chỉ Quản lý / Quản trị. CHỌN ĐÍCH: `Về lớp cũ` (lộ trình cũ chạy tiếp; lớp cũ đã kết thúc thì
 * mở lại cùng lúc) hoặc `Sang lớp mới` (chọn lớp đang học, mở lộ trình mới, lộ trình cũ giữ ở Hành trình; sang Fast Track từ lớp thường phải có Target).
 * Lý do tuỳ chọn. Hoàn tác = `hoan-tac-hoc-lai` (máy chủ trả học viên về đúng trạng thái sau Kết thúc học; lộ trình mới đã có dữ liệu thì từ chối kèm câu rõ).
 * (OV-13m: Bước tiếp sau thi có panel riêng — `PanelBuocTiep`.)
 */
export function HocLaiPanel({ studentId, studentName, lop, onClose, onDone }: ChungViec) {
  const toast = useToast();
  const lf = useLoiForm();
  const { data, error, reload } = useApi<DuLieuHocLai>(`/students/${studentId}/hoc-lai/lop-dich`, [studentId]);
  const tieuDe = NHAN_VIEC['quay-lai'];   // P7: Học lại cũ = "Quay lại học" (một tên mọi nơi)
  const [dich, setDich] = useState<'cu' | 'moi'>('cu');
  const [lopMoiId, setLopMoiId] = useState<number | ''>('');
  const [targetGo, setTargetGo] = useState<string | null>(null);   // null = chưa gõ → dùng Target cũ khi FT → FT
  const [kckGo, setKckGo] = useState<boolean | null>(null);   // OV-9: dấu KCK riêng — null = theo lộ trình cũ
  const [thi, setThi] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [ngayHl, setNgayHl] = useState('');
  const [busy, setBusy] = useState(false);
  const lopMoi = data?.lop.find((l) => l.id === lopMoiId) ?? null;
  const canTarget = dich === 'moi' && !!lopMoi?.ft;
  /* FT → FT: máy chủ giữ Target cũ → điền sẵn, không bắt nhập lại; từ lớp thường lên FT mới bắt buộc. */
  const giuTargetCu = !!data?.lopCu?.ft;
  const tgCu = tachKck(giuTargetCu ? data?.loTrinh.target ?? '' : '');
  const target = targetGo ?? String(tgCu.so ?? '');
  const kck = kckGo ?? tgCu.kck;
  const setTarget = (v: string) => setTargetGo(v);
  const loi = dsLoi([...(dich === 'moi' ? [{ khoa: 'lop', nhan: t('Lớp'), toiThieu: 1 }] : [])], { lop: lopMoiId === '' ? '' : String(lopMoiId) });
  if (canTarget && !giuTargetCu && !target.trim() && !kck) loi.push({ khoa: 'target', nhan: 'Target', lyDo: t('Lên FT cần Target (hoặc tích KCK)') });
  /* Tên lộ trình đúng như hồ sơ gọi: lớp FT = LT1 / RF…, lớp thường = chương trình (FOU…). */
  const tenLoTrinhMoi = lopMoi ? (lopMoi.ft ? lopMoi.route : lopMoi.ma) : null;
  /* RKC: em chưa có lớp cũ → chỉ còn "Sang lớp mới" (máy chủ xếp lớp lần đầu), không chặn cả panel. */
  const coLopCu = !!data?.lopCu;
  useEffect(() => { if (data && !data.lopCu) setDich('moi'); }, [data]);

  const luu = async () => {
    lf.bam();
    if (loi.length) return;
    setBusy(true);
    try {
      const than = {
        date: ngayHl || undefined, lyDo: lyDo.trim() || undefined, moLaiLop: true,
        ...(dich === 'moi' ? { lopMoiId, mucTieu: canTarget && (target.trim() || kck) ? chuTargetKck(target.trim().replace(',', '.') || null, kck) : undefined, thangThi: thi || undefined } : {}),
      };
      await api.post(`/students/${studentId}/hoc-lai`, than);
      for (const k of ['/students', '/classes', '/hoc-vien-lop', '/cases']) invalidate(k);
      invalidateGop('/my-work');   // PTA 30/11: việc hồ sơ tính lúc đọc — sửa xong thì badge / Công việc hết việc đó, không chờ 5 phút
      toast.hoanTac(`${t('Đã cho {ten} quay lại học', { ten: studentName })}${lopMoi ? ` · ${lopMoi.code}` : ''}`, async () => {
        const r = await hoanTacHangLoat('hoc-lai', [studentId]);
        for (const k of ['/students', '/classes', '/hoc-vien-lop', '/cases']) invalidate(k);
        invalidateGop('/my-work');
        if (r.failed.length) { toast.push('error', dichChu(r.failed[0].message)); return; }
        toast.push('ok', t('Đã hoàn tác'));
        onDone();
      }, { key: `hoc-lai:${studentId}` });
      onDone();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };

  return (
    <KhungPanel tieuDe={tieuDe} hocVien={studentName} lop={lop} onDong={onClose}
      chan={{
        daSua: !!lyDo.trim() || !!ngayHl || (coLopCu && dich === 'moi') || lopMoiId !== '',   // em không lớp cũ tự đặt 'moi' — chưa phải người dùng sửa
        conThieu: lf.conThieu(loi),
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luu} disabled={busy || !data}>{tieuDe}</button>,
      }}>
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data ? <Skeleton rows={4} /> : (
          <Khoi tieuDe={tieuDe}>
            <span role="group" aria-label={tieuDe} className="flex flex-wrap gap-1.5">
              {coLopCu && <NutChon chon={dich === 'cu'} onClick={() => setDich('cu')}>{t('Về lớp cũ')}</NutChon>}
              <NutChon chon={dich === 'moi'} onClick={() => setDich('moi')}>{t('Sang lớp mới')}</NutChon>
            </span>
            {dich === 'cu' ? (
              <ul className="m-0 list-none space-y-1 p-0 text-sm text-slate-200">
                <li>{t('Về lớp {lop}', { lop: data.lopCu?.code })}</li><li>{data.loTrinh.chayTiep ? t('Lộ trình chạy tiếp') : t('Lộ trình mới')}{data.loTrinh.ten ? ` · ${data.loTrinh.ten}` : ''}</li>{!data.conHoc && <li>{t('Ra khỏi Lưu trữ')}</li>}
                {data.lopCu?.daKetThuc && <li className="text-soon">{t('Mở lại lớp {ds}', { ds: data.lopCu.code })}</li>}
              </ul>
            ) : (
              <>
                <Truong nhan={t('Lớp')} batBuoc loi={lf.loiCua(loi, 'lop')}>
                  <ChonLop ariaLabel={t('Lớp')} {...lf.o(loi, 'lop')} value={lopMoiId || null} onChange={(id) => setLopMoiId(id ?? '')}
                    ds={data.lop.filter((l) => l.id !== data.lopCu?.id).map((l) => ({ id: l.id, ma: l.code, phu: [l.ft ? 'Fast Track' : l.tenChuongTrinh, l.gvcn ? `${t('GVCN')} ${l.gvcn}` : null, l.siSo != null ? t('{n} HV', { n: l.siSo }) : null].filter(Boolean).join(' · ') }))} />
                </Truong>
                {canTarget && (
                  <>
                    <Truong nhan="Target" batBuoc={!giuTargetCu} as="div" loi={lf.loiCua(loi, 'target')}>
                      <span className="flex flex-wrap items-center gap-3">
                        <input className="field w-full max-w-[8rem]" inputMode="decimal" placeholder={t('Ví dụ: 6.5')} aria-label="Target" {...lf.o(loi, 'target')} value={target} onChange={(e) => setTarget(e.target.value)} />
                        <OKck chon={kck} onChange={setKckGo} />
                      </span>
                    </Truong>
                    <Truong nhan={t('Dự kiến thi')} tuyChon><ONgay kieu="ngay-hoac-thang" value={thi} goiY={t('dd/mm/yyyy hoặc mm/yyyy')} onChange={setThi} /></Truong>
                  </>
                )}
                {lopMoi && (
                  <ul className="m-0 list-none space-y-1 p-0 text-sm text-slate-200">
                    <li>{t('Vào lớp {lop}', { lop: lopMoi.code })}</li><li>{t('Lộ trình mới')}{tenLoTrinhMoi ? ` · ${tenLoTrinhMoi}` : ''}</li><li>{t('Lộ trình cũ giữ ở Hành trình')}</li>{!data.conHoc && <li>{t('Ra khỏi Lưu trữ')}</li>}
                  </ul>
                )}
              </>
            )}
            <Truong nhan={t('Có hiệu lực từ')}><ChonNgayGan value={ngayHl} onChange={setNgayHl} soNgay={30} chuaChon={t('Mặc định: hôm nay')} /></Truong>
            <Truong nhan={t('Lý do')} tuyChon><input className="field w-full" maxLength={2000} value={lyDo} onChange={(e) => setLyDo(e.target.value)} /></Truong>
          </Khoi>
        )}
    </KhungPanel>
  );
}

/**
 * SỬA THÔNG TIN (PR-OV2b, mockup overhaul-2 §6): Họ tên · Ngày sinh * · Email · TVV (chọn người) · Dự kiến thi · Target · Điểm đầu vào (FT);
 * QL / GVCN thêm Tuần bắt đầu + Ghi chú. Admin (`student.edit_info`): Target chỉ đọc, không Tuần bắt đầu / Ghi chú. OV-8b TVV / CX: thêm Ghi chú + Target;
 * [XM-C1] TVV chi nhánh em thêm Tuần bắt đầu (CX không).
 * Target: `cycle.edit` / `student.edit_more` sửa thẳng kèm lý do (`target-revision`); GVCN cùng ô → Đề xuất sửa gửi QL duyệt (`de-xuat-sua`).
 * Lưu một lần, ba phần theo thứ tự (hồ sơ + TVV + điểm đầu vào · lộ trình · Target): phần lỗi báo đúng phần, phần đã lưu nói rõ, panel còn mở.
 */
function ThongTinPanel({ studentName, lop, onClose, onDone, student, cycle, attempts, quyen, onDeXuatSua, tiep }: ChungViec & {
  student: ThongTinEm; cycle: any | null; attempts: any[]; quyen: QuyenSua; onDeXuatSua?: () => void; tiep?: TiepEm;
}) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  /* RKC (chủ SP 07/11, mở Q-B1 — thay SUA-LUU-TRU): em đã lưu trữ sửa được mọi ô như em đang học (lộ trình, Target, điểm đầu vào…), có lịch sử. */
  const quanLy = quyen.canEdit;                        // QL, GVCN
  const doiTuan = !!quyen.doiTuanBatDau;               // Tuần bắt đầu: QL, Quản trị, GVCN · [XM-C1] TVV chi nhánh em (máy chủ `duocDoiMon`)
  const ghiChu = quyen.canEdit || !!quyen.coTheSuaThem;           // QL, GVCN · OV-8b: TVV / CX sửa Ghi chú
  const targetThang = !!quyen.canEditCycle || !!quyen.coTheSuaThem;   // QL / Quản trị · OV-8b: TVV / CX
  const targetDeXuat = quanLy && !targetThang;                    // GVCN
  /* OV-11e → OV-11d (Q8 chủ SP chốt): ô tích KCK chỉ QL / Quản trị / TVV; GVCN, CX, Admin chỉ đọc (máy chủ `reviseTarget` + đề xuất cũng chặn). */
  const oKck = !!quyen.doiKck;   // QUYEN-CN: theo chi nhánh em (trước: mọi vai của tài khoản)
  /* OV-11d (HV-1): đề xuất Target đang chờ duyệt — GVCN không gửi trùng; người gửi Sửa đề xuất ngay tại đây (thay nội dung panel). */
  const dx = student.deXuatTarget ?? null;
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
  const bl = cycle?.baseline ?? null;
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
  const coMon = !!cycle?.coTheDoiMon;   // máy chủ: QL, Quản trị, GVCN, TVV — lộ trình đang chạy (FT; N155: cả lớp thường)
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
    const khoa = !student.dob ? 'ngay-sinh' : !student.email?.trim() ? 'email' : doiTuan && cycle && !tuanCu ? 'tuan' : cycle && !cycle.ratio && !targetCu && !kckCu ? 'target' : null;   // N128 L11: tích KCK = đủ (như máy chủ `missingForStudent`)
    if (khoa) document.getElementById(lf.oId(khoa))?.focus();
  }, [student.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ct = tiep?.chiThieu ?? null;
  /* Ô thiếu chốt lúc mở (cùng luật con trỏ ở trên / `missingForStudent`) — gõ xong ô không nhảy sang mục gập. */
  /* VH3 (#8): máy chủ đòi Tuần / Target theo lộ trình ĐANG CHẠY; hồ sơ có thể chỉ có lộ trình cũ đã đóng (hoặc không có) → web không thấy ô thiếu nào — thì chỉ đường Lộ trình mới. */
  const [thieuLucMo] = useState<string[]>(() => !ct ? [] : ((o: string[]) => (!cycle || !o.length ? [...o, 'lo-trinh'] : o))(
    [!student.dob && 'ngay-sinh', !student.email?.trim() && 'email', cycle && !tuanCu && 'tuan', cycle && !cycle.ratio && !targetCu && !kckCu && 'target'].filter((x): x is string => !!x)));
  const [busy, setBusy] = useState(false);
  /* Lỗi máy chủ gắn đúng ô (câu lỗi mở đầu bằng tên ô); gõ lại thì bỏ. */
  const [loiMay, setLoiMay] = useState<{ khoa: string; nhan: string; lyDo: string } | null>(null);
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
  if (doiTuan && cycle && !tuan && tuanCu) loi.push({ khoa: 'tuan', nhan: t('Tuần bắt đầu'), lyDo: t('Chưa chọn') });
  if (doiTarget && kt) { const d = docTargetKyThi(kt, target); if ('loi' in d) loi.push({ khoa: 'target', nhan: 'Target', lyDo: t('Số nguyên {min}–{max}', { min: kt.min, max: kt.max }) }); }
  else if (doiTarget && (target !== '' || !kck) && !laBand(target)) loi.push({ khoa: 'target', nhan: 'Target', lyDo: target ? t('Band từ 0 đến 9, bước 0.5') : t('Chưa điền — hoặc tích KCK') });
  if (doiTarget) loi.push(...dsLoi([{ khoa: 'ly-do-target', nhan: t('Lý do đổi Target'), toiThieu: 1 }], { 'ly-do-target': lyDo }));
  if (doiDauVao) {
    if (kn.some((x) => x !== '' && !laBand(x))) loi.push({ khoa: 'dau-vao', nhan: t('Điểm đầu vào'), lyDo: t('Band 0–9, bước 0.5') });
    else if (!thuong && !duKn && dv.o !== '' && !laBand(dv.o)) loi.push({ khoa: 'dau-vao', nhan: t('Điểm đầu vào'), lyDo: t('Overall: band 0–9, bước 0.5') });
    else if (!thuong && !duKn && dv.o === '' && kn.some((x) => x !== '')) loi.push({ khoa: 'dau-vao', nhan: t('Điểm đầu vào'), lyDo: t('Nhập đủ L R W S hoặc nhập Overall') });
  }
  if (doiMon && mon?.length === 0) loi.push({ khoa: 'mon', nhan: t('Môn học'), lyDo: t('Chọn ít nhất một môn.') });
  if (loiMay) loi.push(loiMay);
  const cauDoi = tuan !== tuanCu ? cauMtSeDoi(cycle?.lichMt ?? [], attempts, tuan, homNay) : undefined;   // OV-6b1: lịch MT của lớp (API)

  const luu = async () => {
    lf.bam();
    if (loi.length > 0) return;
    setBusy(true);
    const xong: string[] = [];
    let phan = t('Thông tin');
    try {
      const so = (x: string) => (x === '' ? null : Number(x));
      const dauVao = !doiDauVao ? undefined
        : kn.every((x) => x === '') && (thuong || dv.o === '') ? null   // xoá hết = bỏ cả đầu vào (kể cả W gộp)
        : { ...(thuong || duKn ? {} : { overall: so(dv.o) }), listening: so(dv.l), reading: so(dv.r), writing1: so(dv.w1), writing2: so(dv.w2), writing: coW12 ? null : so(dv.w), speaking: so(dv.s) };
      const tvvId = tvv?.kieu === 'tai_khoan' ? tvv.id : null;
      const moiTt: Record<string, unknown> = {
        fullName, dob, email: email.trim(),
        ...(tvvId !== (student.tvv?.id ?? null) ? { consultantUserId: tvvId } : {}),
        ...(ghiChu ? { note: note || null } : {}),
        ...(nhapLienHe ? Object.fromEntries(lhDoi.map((k) => [k, lh[k].trim() || null])) : {}),
      };
      await api.patch(`/students/${student.id}`, { ...moiTt, ...(dauVao !== undefined ? { dauVao } : {}), ...(doiGrammar ? { dauVaoGrammar: grammar.trim() || null } : {}) });
      /* Hoàn tác chỉ phần thông tin / liên hệ: gửi lại giá trị cũ của ĐÚNG các ô vừa đổi (máy chủ ghi nhật ký cả hai lần). */
      const cuTt: Record<string, unknown> = { fullName: student.name, dob: student.dob ?? '', email: student.email ?? '', consultantUserId: student.tvv?.id ?? null,
        note: student.note ?? null, ...Object.fromEntries(TRUONG_LIEN_HE.map((k) => [k, student.lienHe?.[k] ?? null])) };
      const khoaDoi = Object.keys(moiTt).filter((k) => JSON.stringify(moiTt[k]) !== JSON.stringify(cuTt[k]));
      xong.push(t('thông tin'));
      /* Lộ trình — chỉ trường đã đổi (máy chủ kiểm lại). */
      const doi = { ...(doiTuan && cycle && tuan !== tuanCu ? { startWeek: tuan } : {}), ...(cycle && thi !== thiCu ? { examDate: thi } : {}) };
      if (cycle && Object.keys(doi).length) {
        phan = t('Lộ trình');
        await api.patch(`/cycles/${cycle.id}`, doi);
        xong.push(t('lộ trình'));
      }
      if (doiTarget) {
        phan = 'Target';
        const moi = kt ? (target === '' ? null : Number(target)) : kck ? chuTargetKck(target === '' ? null : Number(target), true) : Number(target);
        if (targetThang) { await api.post(`/cycles/${cycle.id}/target-revision`, { newTarget: moi, reason: lyDo.trim() }); xong.push('Target'); }
        else { await api.post(`/students/${student.id}/de-xuat-sua`, { truong: 'target', moi: moi ?? '', lyDo: lyDo.trim() }); invalidate('/yeu-cau'); xong.push(t('đề xuất Target')); }
      }
      if (doiMon) {
        phan = t('Môn học');
        await api.post(`/cycles/${cycle.id}/mon-dang-ky`, { monDangKy: mon });
        xong.push(t('môn học'));
      }
      let daLt: { dao: number; cau: string; cu: string; moi: string } | null = null;
      if (doiLt) {
        phan = t('Lộ trình');
        daLt = await api.post<{ dao: number; cau: string; cu: string; moi: string }>(`/cycles/${cycle.id}/lo-trinh`, { route: lt });
        xong.push(t('lộ trình'));
      }
      for (const k of ['/students', '/cycles', '/attempts', '/classes', '/hoc-vien-lop', '/tong-quan']) invalidate(k);
      invalidateGop('/my-work');   // PTA 30/11: sửa email / Target / ngày sinh… gỡ việc "Bổ sung hồ sơ" ngay
      const cau = targetDeXuat && doiTarget ? t('Đã lưu · Target gửi Head duyệt') : t('Đã lưu');
      if (khoaDoi.length) {
        toast.hoanTac(xong.length > 1 ? `${cau} · ${t('Hoàn tác chỉ phần thông tin')}` : cau, () => {
          api.patch(`/students/${student.id}`, Object.fromEntries(khoaDoi.map((k) => [k, cuTt[k]])))
            .then(() => { for (const k of ['/students', '/hoc-vien-lop']) invalidate(k); invalidateGop('/my-work'); toast.push('ok', t('Đã hoàn tác')); }, (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
        }, { key: `sua-hv:${student.id}` });
      } else if (!daLt) toast.push('ok', cau);
      if (daLt) {
        const r = daLt;
        /* Không ô thông tin nào đổi → toast chung không hiện; giữ câu "Target gửi Quản lý duyệt" ở đây. */
        toast.hoanTac([!khoaDoi.length && targetDeXuat && doiTarget ? cau : null, t('Đã đổi lộ trình {cu} → {moi}', { cu: r.cu, moi: r.moi }), r.cau].filter(Boolean).join(' · '), () => {
          api.post(`/cycles/${cycle.id}/lo-trinh/hoan-tac`, { dao: r.dao })
            .then(() => { for (const k of ['/students', '/cycles', '/attempts', '/classes', '/hoc-vien-lop']) invalidate(k); invalidateGop('/my-work'); toast.push('ok', t('Đã hoàn tác')); },
              (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
        }, { key: `doi-lt:${cycle.id}` });
      }
      onDone();
    } catch (e: any) {
      if (xong.length) { for (const k of ['/students', '/cycles', '/attempts', '/classes', '/hoc-vien-lop']) invalidate(k); invalidateGop('/my-work'); }
      /* P13: lỗi thang Cambridge gắn ô qua `details.o` ("A2 Key: 100–150"). Người dùng đóng hộp xác nhận (`huy`) = không phải lỗi ô. */
      const o = e?.huy ? null : e?.details?.o === 'target' ? { khoa: 'target', nhan: 'Target' } : oCuaLoi(String(e.message ?? ''));
      if (o) setLoiMay({ ...o, lyDo: e?.details?.o === 'target' ? String(e.message) : String(e.message).replace(/^[^:]+:\s*/, '') });
      toast.push('error', xong.length ? t('Đã lưu {ds} · {phan} chưa lưu: {loi}', { ds: xong.join(', '), phan, loi: e.message }) : e.message);
    } finally { setBusy(false); }
  };

  const daSua = fullName !== student.name || dob !== (student.dob ?? '') || email !== (student.email ?? '') || tvv?.kieu === 'tai_khoan' && tvv.id !== student.tvv?.id
    || (!tvv && !!student.tvv) || note !== (student.note ?? '') || tuan !== tuanCu || thi !== thiCu || target !== targetCu || kck !== kckCu || doiDauVao || doiGrammar
    || lhDoi.length > 0 || doiMon || doiLt;

  if (suaDx && dx) {
    return (
      <DeXuatSuaPanel studentId={student.id} studentName={studentName} lop={lop} onClose={onClose} onDone={onDone}
        hienTai={{ target: cycle?.target ?? null, khongCamKet: kckCu, route: cycle?.route ?? null, kyThi: kt }}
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
            <Truong nhan={t('Tuần bắt đầu')} batBuoc={!!tuanCu} loi={lf.loiCua(loi, 'tuan')} phu={cauDoi && dichChu(cauDoi)}>
              <ONgay kieu="tuan" id={lf.oId('tuan')} onBlur={lf.roi('tuan')} invalid={!!lf.loiCua(loi, 'tuan')} value={tuan} onChange={setTuan} />
            </Truong>
          )}
  </>;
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
              {dx?.cuaToi && <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={() => setSuaDx(true)}>{t('Sửa đề xuất')}</button>}
            </div>
          )}
          {doiTarget && (
            <Truong nhan={t('Lý do đổi Target')} batBuoc loi={lf.loiCua(loi, 'ly-do-target')}
              phu={targetDeXuat ? t('Head đọc lý do này khi duyệt.') : t('Ghi vào Hành trình.')}>
              <input className="field w-full" maxLength={2000} {...lf.o(loi, 'ly-do-target')} value={lyDo}
                onChange={(e) => setLyDo(e.target.value)} placeholder={t('Ví dụ: Gia đình đổi kế hoạch thi')} />
            </Truong>
          )}
          {targetDeXuat && onDeXuatSua && (
            <button type="button" className="btn btn-sm btn-ghost self-start min-h-[44px] sm:min-h-0" onClick={onDeXuatSua}>
              {/* #9 (G4-12): người đổi thẳng được lộ trình (ô trên) — đề xuất chỉ còn Target / thông tin khác. */}
              {coLt ? t('Đề xuất sửa Target / thông tin khác…') : t('Đề xuất sửa lộ trình / thông tin khác…')}</button>
          )}
  </>;
  const an = (k: string) => thieuLucMo.includes(k);
  const chanForm = {
        daSua,
        conThieu: lf.conThieu(loi),
        phu: tiep?.conLai ? <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={tiep.boQua} disabled={busy}>{t('Bỏ qua ›')}</button> : undefined,
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luu} disabled={busy}>{busy ? t('Đang lưu…') : tiep?.conLai ? t('Lưu · HV tiếp ›') : t('Lưu')}</button>,
  };
  const phanDay = (
    <>
      <Khoi tieuDe={t('Học viên')}>
        <Truong nhan={t('Họ tên')} batBuoc loi={lf.loiCua(loi, 'ho-ten')}>
          <input className="field w-full" {...lf.o(loi, 'ho-ten')} value={fullName} onChange={(e) => sua(setFullName)(e.target.value)} />
        </Truong>
        {!an('ngay-sinh') && oNgaySinh}
        {!an('email') && oEmail}
        <Truong nhan="TVV" tuyChon loi={lf.loiCua(loi, 'tvv')}
          phu={[student.consultantName ? t('Ghi cũ: “{ten}”', { ten: student.consultantName }) : null,
            !(student.tvvChon ?? []).length ? t('Chưa có tài khoản Tư vấn viên — Quản trị tạo ở Tài khoản') : null].filter(Boolean).join(' · ') || undefined}>
          <ChonNguoi nhom="nhan_vien" choToi={false} choNgoai={false} ds={student.tvvChon ?? []} choTrong={t('— Chưa chọn —')}
            placeholder={t('Chọn tư vấn viên')} ariaLabel="TVV" id={lf.oId('tvv')} invalid={!!lf.loiCua(loi, 'tvv')}
            value={tvv} onChange={sua(setTvv)} khongKhop={(go) => t('Không có tư vấn viên khớp “{go}”', { go })} />
        </Truong>
        {ghiChu && (
          <Truong nhan={t('Ghi chú')} tuyChon>
            <textarea className="field w-full" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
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
                <NutChon key={k} chon={lt === k} className="max-sm:flex-1" onClick={() => sua(setLt)(k)}>{k}</NutChon>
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
          {coMon && (
            <Truong as="div" nhan={cycle.route ? `${t('Môn học')} · FT ${doiLt ? lt : cycle.label}` : t('Môn học')} loi={lf.loiCua(loi, 'mon')}>
              <NutMon ariaLabel={t('Môn học')} value={mon} onChange={sua(setMon)} ds={cycle.route ? null : cycle.monLop} />
            </Truong>
          )}
          {doiMon && monTom && <KhoiKhiLuu dong={monTom.dong} vang />}
          {coDauVao && (
            <Truong as="div" nhan={t('Điểm đầu vào')} tuyChon loi={lf.loiCua(loi, 'dau-vao')} luat={thuong ? t('Có W1 W2 thì W tự tính') : t('Đủ L R W S thì Overall tự tính')}
              phu={bl?.attemptId ? t('Đang lấy từ MT{n} · gõ tay thì thay', { n: bl.attemptNo ?? '' }) : undefined}>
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
            {an('ngay-sinh') && oNgaySinh}
            {an('email') && oEmail}
            {/* VH3 (#9): không quyền đổi tuần — nói ai sửa được (Head · GVCN · TVV, `doiTuanBatDau`). */}
            {an('tuan') && (doiTuan ? oTuan : <p className="m-0 text-sm text-slate-300">{t('Tuần bắt đầu')}: <span className="text-slate-500">{t('chưa có — Head, GVCN hoặc TVV của HV sửa được')}</span></p>)}
            {an('target') && oTarget}
            {/* VH3 (#8): HV đang học lớp nhưng chưa có lộ trình chạy — máy chủ vẫn đòi Tuần bắt đầu (FT: Target); ô sửa chỉ có khi có lộ trình → chỉ bước thật. */}
            {an('lo-trinh') && <p className="m-0 text-sm text-slate-300">{t('Tuần bắt đầu · Target: HV chưa có lộ trình đang chạy —')} <Link className="link font-semibold" to={duongHoSoHocVien(student.id)}>{t('mở Lộ trình mới ở hồ sơ HV ›')}</Link></p>}
            <details className="bg-chi-tiet" open={!thieuLucMo.length || undefined}>
              <summary><b className="font-semibold text-slate-100">{t('Thông tin khác')}</b></summary>
              <div className="flex flex-col gap-3">{phanDay}</div>
            </details>
          </div>
        </div>
      </KhungPanel>
    );
  }
  return (
    <KhungPanel hd="sua-thong-tin" tieuDe={tiep && tiep.tong > 1 ? `${NHAN_VIEC.info} · ${t('HV {stt}/{tong}', { stt: tiep.stt, tong: tiep.tong })}` : NHAN_VIEC.info} hocVien={studentName} lop={lop} onDong={onClose}
      /* GD-4b Q68: đi theo việc Bổ sung hồ sơ (`tiep` — chỉ PanelBoSungHoSo truyền) → dòng quy chế. */
      quyChe={tiep ? quyCheBoSungHoSo() : null}
      chan={chanForm}>
      {phanDay}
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
    ['Điểm đầu vào', 'dau-vao'], ['SĐT HV', 'phone'], ['SĐT phụ huynh', 'parentPhone'], ['Tuần bắt đầu', 'tuan']];
  const x = o.find(([vi]) => m.startsWith(vi) || m.startsWith(dichChu(vi)));
  if (!x) return m.includes('Target') ? { khoa: 'target', nhan: 'Target' } : null;
  return { khoa: x[1], nhan: dichChu(x[0] === 'SĐT HV' ? NHAN_LIEN_HE.phone : x[0] === 'SĐT phụ huynh' ? NHAN_LIEN_HE.parentPhone : x[0]) };
}
