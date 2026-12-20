import { lazyHop } from '../../ui/lazyHop.tsx';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BaoDuongCha, DauViecCongViec, HienLaiPanel, KhungPanel, NUT_DONG, NhapViec, Truong } from '../../ui/KhungPanel.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { ChipHan, HanViecXong } from '../../ui/Nhan.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { duongHoSoHocVien, khoaGopCua } from '@shared/domain/index.ts';
import { XemCaseViec, useXem } from '../../lib/quayLai.ts';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { chonNguoi, phuGv } from '../classes/ClassCreatePanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { NganCase } from '../students/NganCase.tsx';
import { tenNganCase, type CaseDetail } from '../cases/CasePanel.tsx';
import { DoiNguoiPhuTrach } from '../cases/DoiNguoiPhuTrach.tsx';
import { PanelHoiTinhHinh } from '../yThuc/TinhHinh.tsx';
import { NganViecVanHanh } from '../worklist/MgmtTasksPage.tsx';
import { KhoiGiaoViec, OChu, dongLichSuGiao, type KhoiGv, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { useAnhO } from '../../ui/HangAnh.tsx';
import { MucViecCon, TuyenViec } from './MucViecCon.tsx';
import { KhoiCasePa, MoCaseTaiCho } from './KhoiCasePa.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { lucVn } from './gioVn.ts';
import type { ChaSos } from '../yThuc/kieu.ts';
import { LuoiChamLop, duongCham, duongDiemTheoLuot, type BangTheoLuot, type Cham } from '../cham/LuoiChamLop.tsx';
import { LuoiNhung } from '../test/lichTest/LuoiNhung.tsx';
import { khopKn } from '../cham/LuoiFT.tsx';
import { oThuong } from '../cham/LuoiThuong.tsx';
import { CaseLo } from './CaseLo.tsx';
import { PanelXetKyVong } from './PanelXetKyVong.tsx';
import { tenBoEm } from './DanhSachViec.tsx';
import { KHOA_CHAM_SPEAKING, TRAN_CHU_DAI, conThieuFt, demBaiViec, LOAI_HAN_CUA_VIEC, duongLichTest, emCuaViec, laViecChamCheo, tenMon, tuanLich, quyCheNhapDiem, quyChePhanCong, quyChePhoiHopSos, quyChePhoiHopTvv } from '@shared/domain/index.ts';
import { PanelChamSpeaking } from './PanelChamSpeaking.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { laLo, soCuaKhoa } from './lamTaiCho.ts';
import { LoYThucPanel } from '../yThuc/LoYThucPanel.tsx';
import { PanelTraLai } from './PanelTraLai.tsx';
import type { CoordTurn } from '../yThuc/PhoiHopSosSection.tsx';
import type { TomTuyen, Tuyen } from '../yThuc/kieu.ts';
import { KhoiTuyen, MoViecBuoc, soBuocConMo } from '../yThuc/KhoiTuyen.tsx';
import { BangPhoiHop, FormBo, TheDeNghiBo, khoiPhucDuoc, nhanBo } from '../yThuc/BangPhoiHop.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { DsEmBanGiao } from '../classes/banGiaoChung.tsx';
import { ghiViecMo } from '../../lib/hdNgCanh.ts';
import { useGiaoViec } from './KhoiGiaoViec.tsx';
import { BlNhatKy, BocThan, HangHoanThanh, type ChiXem, type KhungCuaViec } from './KhungViecChung.tsx';
import { KhoiDauCham, PanelNhapDiemTuan, chanViecTiep, hetViec, useXongViecCham } from './PanelNhapDiemTuan.tsx';
import { KhoiTheoDoiCase, caseCuaViec } from './KhoiTheoDoiCase.tsx';
import { khoaChamTheoDoi, useTheoDoiViec } from './theoDoiViec.tsx';
import { dauTuViec } from './dauPanelViec.tsx';
import { PanelXemViec } from './PanelXemViec.tsx';
import { PanelTheoDoiBc } from './PanelTheoDoiBc.tsx';
import { BinhLuanViec } from './BinhLuanViec.tsx';
const PanelChotNgayThi = lazyHop(() => import('./PanelSauThi.tsx').then((x) => x.PanelChotNgayThi));
const PanelSauThi = lazyHop(() => import('./PanelSauThi.tsx').then((x) => x.PanelSauThi));
const PanelBaoPhTvv = lazyHop(() => import('./PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));
const PanelBaoPhNhieu = lazyHop(() => import('./PanelBaoPhNhieu.tsx').then((x) => x.PanelBaoPhNhieu));
const PanelMeeting = lazyHop(() => import('./PanelMeeting.tsx').then((x) => x.PanelMeeting));
const PanelNhanTin = lazyHop(() => import('./PanelNhanTin.tsx').then((x) => x.PanelNhanTin));
const PanelVietBcViec = lazyHop(() => import('../classes/TabBaoCaoPh.tsx').then((x) => x.PanelVietBcViec));
const KhaiBacLoPanel = lazyHop(() => import('../yThuc/KhaiBacLoPanel.tsx').then((x) => x.KhaiBacLoPanel));
const KhaiBacPanel = lazyHop(() => import('../yThuc/KhaiBacPanel.tsx').then((x) => x.KhaiBacPanel));
const SuaThongTinMotEm = lazyHop(() => import('../students/StudentManagePanel.tsx').then((x) => x.SuaThongTinMotEm));
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const PanelChotLoTrinh = lazyHop(() => import('../classes/CuoiKhoaLop.tsx').then((x) => x.PanelChotLoTrinh));
const StudentPlanPanel = lazyHop(() => import('../students/StudentPlanPanel.tsx').then((x) => x.StudentPlanPanel));
const BanGiaoPanel = lazyHop(() => import('../classes/BanGiaoPanel.tsx').then((x) => x.BanGiaoPanel));
const XacNhanXuLyPanel = lazyHop(() => import('../yThuc/XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));
const XuLyDaXong = lazyHop(() => import('../yThuc/XuLyDaXong.tsx').then((x) => x.XuLyDaXong));
const BanGiaoGvPanel = lazyHop(() => import('../classes/BanGiaoGvPanel.tsx').then((x) => x.BanGiaoGvPanel));
const PanelNhapDiemLop = lazyHop(() => import('../cham/PanelNhapDiemLop.tsx').then((x) => x.PanelNhapDiemLop));

/**
 * PANEL PHẢI CỦA MỘT VIỆC — dùng lại đúng panel sẵn có (không viết lại): `NganCase` đúng việc, `BanGiaoPanel`, form Ý thức, `NganViecVanHanh`,
 * `MotKyNang` (danh sách em một kỹ năng, ô mở hộp nhập điểm "Lưu · em tiếp ›"). Nơi gọi bọc `KhungTaiCho` để panel nằm tại chỗ.
 * `onDaLam`: việc vừa có thay đổi đã lưu — nơi gọi giữ dòng ở chỗ cũ (mờ + gạch khi máy chủ không còn trả việc đó).
 */
type PropsViec = {
  it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null;
  /** CHOT-LO-TRINH-PANEL: việc làm DẦN (Chốt lộ trình — chốt xong một phần, dòng vẫn còn): tải lại danh sách MỘT lần để số "n em" đổi ngay, không ẩn dòng như `onDaLam`. */
  onTaiLai?: () => void;
  /** CV-LOI (CV-09): panel do trang tự mở (không phải người bấm) — lưới điểm không đặt con trỏ, không cuộn. */
  tuMo?: boolean;
  /** OV-13c: mở một việc khác tại chỗ (Xác nhận PA cùng lúc → "Đề xuất PA khác cho em này…" mở panel Xác nhận PA của em đó). */
  onMo?: (it: WorkItem) => void;
  /** UI-CV-TVV: tên em của việc kế ("Việc kế: Lý Tuấn Bình"). */
  tenTiep?: string | null;
  /** M6 6b-3 (V19): view Case ghi lên URL `?panel=case` — Back trình duyệt lùi một view, F5 giữ view (trang Công việc). */
  xemUrl?: boolean;
  /** KHUÔN A (25/11): Chấm Speaking — lớp đang mở (`?lc=`) và báo lớp vừa chọn ("Lớp tiếp ›"). */
  lopCham?: number | null; onLopCham?: (classId: number) => void;
};
/**
 * NEN-PANEL (K12): khoá nháp = khoá việc — chữ đang gõ trong panel của việc này giữ ở máy tới khi lưu / bỏ.
 * M6 6b-3 (mockup panel-pilot ②c): panel việc là ngăn xếp view (`useXem`) — "Xem Case" (đầu panel) vào view Case NGAY TRONG panel việc, "‹ {việc}" về
 * đúng form: form việc vẫn gắn (ẩn) nên chữ, lựa chọn, trạng thái lưu còn nguyên; không panel chồng panel. ✕ ở view Case = đóng cả panel.
 */
export function PanelViec(p: PropsViec) {
  const xem = useXem({ url: p.xemUrl, dau: ['viec'] });
  /* HD3-1 (15 mục 8.2): "?" đọc DÒNG VIỆC đang mở → tầng 1 = thẻ của loại việc; dải "làm thay / chỉ xem" theo `mine` của dòng. */
  const { group, key, tieuDe, classCode, mine, chonPa } = p.it;
  const chuaGiu = p.it.ownerId == null;
  useEffect(() => ghiViecMo({ group, key, tieuDe, lop: classCode, mine, chonPa, chuaGiu }), [group, key, tieuDe, classCode, mine, chonPa, chuaGiu]);
  const caseViec = p.it.con?.length ? null : p.it.caseId ?? null;
  /* E1 (mockup v33 e1): việc chính SOS mở Case của một kỹ năng tại chỗ — view `case-{id}` (‹ về việc chính). */
  const cuoi = xem.ds[xem.ds.length - 1] ?? '';
  const caseKhac = /^case-(\d+)$/.exec(cuoi)?.[1];
  const caseId = caseKhac ? Number(caseKhac) : caseViec;
  const dangXemCase = caseId !== null && (cuoi === 'case' || !!caseKhac);
  /* Nút vừa bấm ("Xem Case" / ‹) ẩn theo lớp của nó — focus sang lớp vừa hiện, người dùng bàn phím không mất chỗ. */
  const lopViec = useRef<HTMLDivElement>(null);
  const lopCase = useRef<HTMLDivElement>(null);
  const { xong, nguoiXong, phuTrachNay, neoLo } = p.it;
  const toi = useSession().session?.user?.fullName ?? null;
  const tdCase = useTheoDoiViec('case', p.it.group === 'no_owner' && p.it.caseId ? String(p.it.caseId) : null);
  const chiXem = xemCua(p.it, toi, tdCase);
  /* N251 ②: dòng Bàn giao xong có khung của đợt (`khungViec`) → Tuyến ở khung chung (`MucViecCon`), không vẽ Tuyến lô lần hai. */
  const loRieng = neoLo && !p.it.khungViec ? neoLo : null;
  const dauXong = useMemo(() => (xong ? <><HangHoanThanh xong={xong} nguoi={nguoiXong} nay={phuTrachNay} />{loRieng ? <TuyenLoXong neo={loRieng} /> : null}</> : null), [xong, nguoiXong, phuTrachNay, loRieng]);
  const truoc = useRef(dangXemCase);
  useEffect(() => {
    if (truoc.current === dangXemCase) return;   // chỉ khi đổi lớp — mở panel (kể cả StrictMode chạy effect hai lần) không giành focus (CV-09)
    truoc.current = dangXemCase;
    (dangXemCase ? lopCase : lopViec).current?.querySelector<HTMLElement>('section[tabindex]')?.focus();
  }, [dangXemCase]);
  return (
    <NhapViec khoa={p.it.key} cu={khoaGopCua(p.it)}>   {/* N272 a3: nhóm còn một HV đổi khoá `gop:…` → `action:…` — nháp cũ theo sang */}
      <HienLaiPanel.Provider value={dangXemCase ? xem.lui : null}>
        <XemCaseViec.Provider value={caseViec !== null ? () => xem.vao('case') : null}><MoCaseTaiCho.Provider value={(id) => xem.vao(`case-${id}`)}>
          <div ref={lopViec} hidden={dangXemCase}>
            <HanViecXong.Provider value={xong ? { han: p.it.due ?? null } : null}><BocThan k={khungCua(p.it)} xem={chiXem} onXoa={p.onDong} dau={dauXong}><KhoiTheoDoiCase caseId={caseCuaViec(p.it)}><PanelMotViec {...p} /></KhoiTheoDoiCase></BocThan></HanViecXong.Provider>
          </div>
        </MoCaseTaiCho.Provider></XemCaseViec.Provider>
      </HienLaiPanel.Provider>
      {dangXemCase && (
        <div ref={lopCase}>
          <NganCase caseId={caseId} viecBanDau={{ loai: 'case' }} paViec={p.it.paId ?? null} tuSos={!!caseKhac} hocVien={p.it.studentId !== null ? p.it.studentName : null} lop={p.it.classCode} onClose={p.onDong} onChanged={(paId) => { if (paId == null || p.it.paId == null || paId === p.it.paId) p.onDaLam(); }}
            veNguon={{ nhan: tenBoEm(p.it), onClick: xem.lui }} />
        </div>
      )}
    </NhapViec>
  );
}

/**
 * BỔ SUNG HỒ SƠ THIẾU (chủ SP 06/11): bấm dòng → sửa thông tin từng em NGAY TẠI CHỖ (panel Sửa thông tin sẵn có), con trỏ ở ô còn thiếu;
 * "Lưu · em tiếp ›" / "Bỏ qua ›" qua em kế; hết em thì đóng. Danh sách em chốt lúc mở (lưu xong dòng việc có thể đổi nhưng thứ tự không nhảy).
 * Không chuyển trang, không đụng bộ lọc / vị trí cuộn của trang đang đứng.
 */
/** LPB-3: khung chung của dòng (máy chủ `khungViec`); Bàn giao môn chưa có dòng → lớp + môn để mở (`ban_giao_mon:{lớp}:{môn,…}` — gộp nhiều môn: môn đầu, như máy chủ `khungId`). */
/* N212: dòng dựng từ bước Tuyến (`viecCuaBuoc`, không `khungViec`) của Bàn giao (lớp · môn · đổi GV) → cùng khung như dòng danh sách (khối việc + Tuyến của việc chính). */
const khungBuoc = (it: WorkItem): WorkItem['khungViec'] | null => {
  const [l, id, id2] = it.key.split(':');
  /* N238: Bàn giao Đổi GV đã xong — khung của chính phiếu (`ban_giao_gv` không dùng lại cho đợt sau). GVCN / GVBM: khung theo lớp dùng lại mọi đợt → không gắn; tuyến lô vẽ ở `TuyenLoXong`. */
  if (l === 'ban-giao-xong' && id === 'gv') return { loai: 'ban_giao_gv', id: Number(id2) || null };
  return l === 'ban_giao' ? { loai: 'ban_giao', id: it.classId ?? null } : l === 'ban_giao_gv' ? { loai: 'ban_giao_gv', id: Number(id) || null } : l === 'ban_giao_mon' ? { loai: 'ban_giao_mon', id: null } : null;
};
/** N238: Bàn giao GVCN / GVBM đã xong — Tuyến của LẦN chuyển đó (`chuyen_lop_lo:{lệnh neo}`), một GET khi mở; lỗi / không quyền → không vẽ. */
function TuyenLoXong({ neo }: { neo: number }) {
  const { data, error } = useApi<Tuyen>(`/tuyen/chuyen_lop_lo/${neo}`, [neo]);
  /* PR-20b (N242): việc con của khung Chuyển lớp — đã xong vẫn có "Quay lại việc chính" (như lúc còn mở, KhoiGiaoViec `khungChinh`). */
  const baoCha = useContext(BaoDuongCha);
  const moViec = useContext(MoViecBuoc);
  const k = data?.khung ?? null;
  useEffect(() => {
    if (!baoCha || !k) return undefined;
    baoCha({ nhan: k.ten, onClick: moViec?.({ loai: 'mgmt', id: k.id }) ?? null, khoa: `mgmt:${k.id}` });
    return () => baoCha(null);
  }, [baoCha, k?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  return error ? null : <div className="pt-3"><KhoiTuyen tuyen={data} /></div>;
}
/**
 * PR-38c (N251, chủ SP 16/12 chỉ xem, không migrate): việc không có bản ghi giao việc — khối Phụ trách · Hạn từ dòng Công việc + Bình luận theo khoá sẵn có.
 * Không Bình luận khi việc không có id số (Theo dõi BC đợt — [XM] cột khoá chữ) hoặc mỗi HV đã có luồng riêng (Xử lý vi phạm nhiều HV).
 */
/** Dòng lớp của `PanelPhoiHop` (không phải việc lẻ / việc chính SOS / việc Meeting một HV) — cùng điều kiện rẽ nhánh ở `PanelMotViec`. */
const laDongLopPh = (it: WorkItem) => (it.group === 'phoi_hop_sos' && !it.key.startsWith('sos_cha:') && !it.key.startsWith('phoi_hop_viec:') && !it.key.startsWith('phoi-hop-giao-xong:'))
  || (it.group === 'phoi_hop_tvv' && !(it.viecId && !it.con?.length));
function xemCua(it: WorkItem, toi: string | null, tdCase: { o: ReactNode; nhatKy: ReactNode }): ChiXem | null {
  const lo = it.group === 'yt_xu_ly' && laLo(it);
  const thi = it.group === 'missing_data' && it.kind === 'thi' && it.key.startsWith('moc:');
  /* Dòng lớp Phối hợp SOS / Meeting CX (GVCN, nhiều HV): chưa giao — Phụ trách · Hạn chỉ xem; việc lẻ đã có khối giao (`useGiaoViec`). Khoá lớp × khoá chữ → không Bình luận ([XM] như khoá ghép). */
  const lopPh = laDongLopPh(it);
  if (!['ky_vong_dau_ra', 'bc_ph_dot', 'khai_bac', 'no_owner'].includes(it.group) && !lo && !thi && !lopPh) return null;
  const pt = it.mine ? toi ?? '' : it.owner ?? (it.ownerId == null ? t('Chưa có người') : '');
  const bl = it.group === 'ky_vong_dau_ra' && it.classId ? { loai: 'ky_vong', id: it.classId }
    : it.group === 'khai_bac' && it.classId ? { loai: 'khai_bac', id: it.classId }
    : thi ? { loai: 'ngay_thi', id: soCuaKhoa(it.key)! }
    : it.group === 'no_owner' && it.caseId ? { loai: 'case', id: it.caseId } : null;
  const caseCo = it.group === 'no_owner' && !!it.caseId;
  return { pt, han: it.due, loaiHan: lopPh ? 'phoi-hop' : LOAI_HAN_CUA_VIEC[it.group] ?? (it.group === 'khai_bac' ? 'xu-ly-vi-pham' : 'viec-van-hanh'), bl,
    theoDoi: caseCo ? tdCase.o : null, nhatKy: caseCo ? tdCase.nhatKy : null };
}
const khungCua = (it: WorkItem): KhungCuaViec | null => {
  const k = it.khungViec ?? khungBuoc(it);
  return k ? { ...k, lopId: it.classId, mon: it.key.startsWith('ban_giao_mon:') ? it.key.split(':')[2]?.split(',')[0] ?? null : null } : null;
};

function PanelBoSungHoSo({ emIds, lop, ten, thieu, onDong, onDaLam }: { emIds: readonly number[]; /** [XM7]: lớp của TỪNG em (dòng gộp nhiều lớp). */ lop: (id: number) => string | null; ten: (id: number) => string;
  /** CV-5c (d26): trường còn thiếu của từng HV — chữ máy chủ (`emBoSung.thieu`, "Email · Target"), không gọi thêm. */ thieu: (id: number) => string; onDong: () => void; onDaLam: () => void }) {
  const [ds] = useState(emIds);
  const [i, setI] = useState(0);
  const [xong, setXong] = useState<number[]>([]);
  const daLuu = useRef(false);
  const tiep = () => (i + 1 < ds.length ? setI(i + 1) : onDong());
  const chuThieu = (id: number) => thieu(id).split(' · ').filter(Boolean).map((x) => dich(x)).join(' · ');
  const dsLop = [...new Set(ds.map(lop).filter(Boolean))];
  const dsThieu = [...new Set(ds.flatMap((id) => chuThieu(id).split(' · ')).filter(Boolean))];
  /* CV-5c (mockup v30 d26): HV trái (dòng phụ chỉ trường thiếu — mã lớp ở đầu panel; ✓ khi vừa lưu) — bấm HV nào mở HV đó; bên phải chỉ ô còn thiếu (`tiep.chiThieu`). */
  const dsHv = (
    <DsEmBanGiao nhan={t('Học viên cần bổ sung')} ds={ds.map((id) => ({ id, ten: ten(id) }))} chon={ds[i]} onChon={(id) => setI(ds.indexOf(id))}
      trangThai={(e) => (xong.includes(e.id) ? { khoa: 'du', nhan: '✓' } : null)}
      nhanPhai={(e) => chuThieu(e.id)} />
  );
  /* PTA rà #2453 (N113, LPB-1): việc khung Bổ sung hồ sơ — khối Phụ trách · Hạn · Theo dõi + Nhật ký của HV đang mở (đơn vị việc = HV, máy chủ `SID_KHUNG`). */
  const k = useMemo<KhungCuaViec>(() => ({ loai: 'bo_sung_ho_so', id: ds[i] }), [ds, i]);
  return (
    <BocThan k={k}>
    <SuaThongTinMotEm key={ds[i]} studentId={ds[i]} studentName={ten(ds[i])} lop={lop(ds[i])}
      tiep={{ stt: i + 1, tong: ds.length, conLai: i + 1 < ds.length, boQua: tiep,
        chiThieu: { tieuDe: t('Bổ sung hồ sơ · {n} HV', { n: ds.length }), ngCanh: [...dsLop, dsThieu.join(' · ')].filter(Boolean).join(' · '), dsHv } }}
      /* Panel Sửa thông tin gọi onDone() rồi onClose() sau khi lưu — onClose ngay sau onDone không phải "người dùng đóng". */
      /* L20 (chủ SP 07/12): lưu HV cuối không tự đóng panel — panel giữ, HV có ✓; "Bỏ qua ›" ở HV cuối vẫn đóng như cũ. */
      onDone={() => { daLuu.current = true; setXong((x) => [...x, ds[i]]); onDaLam(); if (i + 1 < ds.length) setI(i + 1); }}
      onClose={() => { if (daLuu.current) { daLuu.current = false; return; } onDong(); }} />
    </BocThan>
  );
}

function PanelMotViec({ it, tuMo = false, onDong, onDaLam, onTiep, onMo, tenTiep, onTaiLai, lopCham, onLopCham }: PropsViec) {
  const lop = it.classCode;
  const hv = it.studentId !== null ? it.studentName : null;
  const doi = () => { invalidate('/my-work'); onDaLam(); };
  /* PR-62 (cùng lỗi PR-60 ở CaseLo): Case báo đổi kèm PA — PA khác PA của việc (vd vừa + Thêm PA, id mới) không làm xong việc này. */
  const daLamPa = (paId?: number) => { if (paId == null || it.paId == null || paId === it.paId) onDaLam(); };
  switch (it.group) {
    case 'ky_vong_dau_ra':
      return <PanelXetKyVong key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'cause':
      /* CV-3b (N106, mockup v30 d4): dòng gộp Mô tả Case nhiều HV → khung lô (HV trái + thân Case phải). */
      if (it.con) return <CaseLo key={it.key} it={it} loai="mo-ta" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      return <NganCase key={it.key} caseId={it.caseId!} viec="xac-nhan" hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    /* R3-W1 (rà 24/11): Xác nhận Case · Speaking (chấm chéo) — cùng phần Mô tả của panel Case (chọn nhận xét chấm chéo / giữ / viết khác), tại chỗ. */
    case 'ghi_nhan_xet': case 'xem_nx_s':
      if (it.con) return <CaseLo key={it.key} it={it} loai="mo-ta" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      return <NganCase key={it.key} caseId={it.caseId!} viec="ghi-nhan-xet" hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    case 'xac_nhan_pa':
      /* CV-3b (d4b): khung lô — "Xác nhận cả n HV" mở form lô sẵn có trong thân. */
      if (it.con) return <CaseLo key={it.key} it={it} loai="xac-nhan-pa" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      return <NganCase key={it.key} caseId={it.caseId!} paId={it.paId} viec="xac-nhan-pa" hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    /* N131: Mini Test = lần ghi cuối Kết quả PA Bổ trợ miễn phí — CÙNG form Kết quả PA (ô Mini Test ở lần cuối), không khối / việc riêng. */
    case 'ghi_ket_qua_pa': case 'mini_test':
      /* CV-3b (N106 PTA chốt, d5c): dòng gộp cùng lớp + cùng kỳ → khung lô (N266: ghi từng PA, không ghi gộp). */
      if (it.con) return <CaseLo key={it.key} it={it} loai="ghi-ket-qua" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      /* CASE-PA-UI b (v16 a · e1): mọi việc Kết quả PA mở CÙNG panel Case — thẻ PA đích mở sẵn form Ghi kết quả (thay panel ghi nhanh riêng). */
      /* PR-62: dòng đã xong cùng khoá `action:{PA}` với kỳ đang mở → đổi xong / chưa xong dựng lại thân (form Sửa ↔ form kỳ mở). */
      return <NganCase key={`${it.key}${it.xong ? ':xong' : ''}`} caseId={it.caseId!} paId={it.paId} viec={it.xong ? 'sua-ket-qua' : 'ghi-ket-qua'} hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    /* N222 ③ (N219 A3): Nhận Case — panel Case tại chỗ; khối Tiếp tục / Dừng hẳn (`KhoiBanGiao`) nằm sẵn đầu panel khi Case đang chờ nhận. */
    case 'nhan_case':
      if (it.con) return <CaseLo key={it.key} it={it} loai="mo-ta" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      return <NganCase key={it.key} caseId={it.caseId!} hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    case 'no_plan':
      if (it.con) return <CaseLo key={it.key} it={it} loai="xac-nhan-pa" onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
      return <NganCase key={it.key} caseId={it.caseId!} viec="them-pa" hocVien={hv} lop={lop} onClose={onDong} onChanged={daLamPa} onTiep={onTiep} />;
    case 'score':
      /* R1-LUU-TIEP: mọi việc chấm có "Việc tiếp ›" ở chân panel + trong hộp nhập điểm khi hết phần người xem. */
      /* CV-SUA-1011: dòng theo dõi (việc của GV khác) — hàng đợi của chính GV đó, không của người xem. */
      if (it.key === KHOA_CHAM_SPEAKING) return <PanelChamSpeaking key={it.key} nguoi={it.mine ? null : it.ownerId} lop={lopCham} onLop={onLopCham} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      /* N39 (chủ SP 05/11): việc chấm có tuần thi — kể cả Speaking chấm chéo — mở lưới TUẦN + LỚP, chỉ em có bài tuần đó; không mở bảng cả lớp theo đợt MT. */
      /* N225: key theo môn của việc — chuyển một phần (máy chủ bỏ môn khỏi dòng, cùng key) dựng lại panel với cột / dòng phụ mới. */
      if (it.con || it.periodId) return <PanelNhapDiemTuan key={`${it.key}:${[it, ...(it.con ?? [])].map((x) => (x.kns ?? []).join('')).join('|')}`} it={it} tuMo={tuMo} onDong={onDong} onDaLam={doi} onTiep={onTiep} onTaiLai={onTaiLai} />;
      return <PanelNhapDiem key={it.key} it={it} tuMo={tuMo} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'bao_cao_ph':
      /* Rà #2353 P1-2 (N83): khoá `bc-ph:{người}:{lớp}:{đợt}` — đợt có dấu ":" (`thang:2026-11`). */
      return <PanelVietBcViec key={it.key} lopId={it.classId!} dot={it.key.split(':').slice(3).join(':')} nguoi={it.ownerId ?? null} khoa={it.key} onDong={onDong} onXong={doi} />;
    case 'ban_giao':
      /* PR-B: bàn giao khi đổi GV — `ban_giao_gv:{id}`. */
      if (it.key.startsWith('ban_giao_gv:')) return <BanGiaoGvPanel key={it.key} id={Number(it.key.split(':')[1])} onClose={onDong} onDone={doi} onTiep={onTiep} />;
      /* XM-2: dòng đã xong `ban-giao-xong:{gvcn|gvbm|gv}:{id}[:môn]` — Đổi GV mở phiếu Đổi GV; GVBM mở đúng môn của phiếu (`lenhId` máy chủ). */
      if (it.key.startsWith('ban-giao-xong:gv:')) return <BanGiaoGvPanel key={it.key} id={Number(it.key.split(':')[2])} onClose={onDong} onDone={doi} onTiep={onTiep} />;
      return <BanGiaoPanel key={it.key} classId={it.classId!} mon={it.key.startsWith('ban_giao_mon:') ? it.key.split(':')[2] ?? null : it.key.startsWith('ban-giao-xong:gvbm:') ? it.key.split(':')[3] ?? null : null}
        lenhId={it.lenhId ?? null} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    case 'yt_xu_ly':
      if (laLo(it)) {
        return <LoYThucPanel key={it.key} classId={it.classId!} lop={lop} viec="xu-ly"
          studentIds={it.con!.map((c) => c.studentId!).filter((x) => x !== null)} onClose={onDong} onDone={doi} />;   // PR-38c: hạn ở khối chỉ xem (`xemCua`)
      }
      /* N238 (chủ SP 17/12): việc đã xong — CÙNG khung "Xử lý · {HV}", gắn cố định lần xử lý của đợt đó (tuyến `vi_pham:{lần}`), không đọc đợt đang mở. */
      if (it.key.startsWith('yt-xong:')) return <XuLyDaXong key={it.key} studentId={it.studentId!} lan={it.lanXuLy ?? null} vpIds={it.vpIds ?? []} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} />;
      return <XacNhanXuLyPanel key={it.key} studentId={it.studentId} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    /* N283: link cũ tới việc "Đã thực hiện" (bỏ từ N278 ②) — mở lần xử lý đó, không để khung trống. */
    case 'yt_thuc_hien':
      return <XuLyDaXong key={it.key} studentId={it.studentId!} lan={soCuaKhoa(it.key)} vpIds={[]} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} />;
    case 'yt_hoi_tinh_hinh':
      /* TINH-HINH (mockup v20 F2): TVV hỏi tình hình — GVCN ghi kết quả tại chỗ. */
      return <PanelHoiTinhHinh key={it.key} id={soCuaKhoa(it.key)!} ten={it.studentName} lop={lop} cauHoi={it.reason ?? ''} han={it.due} dau={dauTuViec(it)}
        onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'yt_tra_lai':
      /* TL-2 (mockup v22 T4 / T5): Vi phạm / lần xử lý bị trả lại — GV chọn Sửa rồi gửi lại · Giữ nguyên + trả lời · Xoá (cả lần: Thu hồi) tại chỗ. */
      return <PanelTraLai key={it.key} id={soCuaKhoa(it.key)!} lop={lop} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'khai_bac':
      /* GD-4d: gọi thẳng panel lô (LoYThucPanel chỉ chuyển tiếp 'cap-bac') để truyền việc kế. */
      if (it.studentId === null) return <KhaiBacLoPanel key={it.key} classId={it.classId!} lop={lop} studentIds={it.emIds ?? null} onClose={onDong} onDone={doi} onTiep={onTiep} tenViec={t('Xác nhận cấp bậc vi phạm HV cũ')} />;
      return <KhaiBacPanel key={it.key} studentId={it.studentId} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    case 'mgmt':
      return <NganViecVanHanh key={it.key} taskId={soCuaKhoa(it.key)} onClose={onDong} onDone={doi} xemCon={it.xemCon} />;
    /* UI-CV-TVV (mockup `tvv.html`): KQ thi thật + Chọn bước tiếp = MỘT panel Sau thi hai bước. */
    case 'buoc_tiep': case 'thi_that':
      return <PanelSauThi key={it.key} cycleId={soCuaKhoa(it.key)!} em={{ id: it.studentId!, ten: it.studentName }} lop={lop} onDong={onDong} onDaLam={doi} onTiep={onTiep} tenTiep={tenTiep} viecThiThat={it.group === 'thi_that'} />;
    case 'bao_ph_yt':
      /* TUYEN-2 (mockup v27 T11a): dòng lớp × nguồn "n em" → panel nhiều em, khay từng em. */
      if (it.con?.length) return <PanelBaoPhNhieu key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      return <PanelBaoPhTvv key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} tenTiep={tenTiep} />;
    case 'phoi_hop_tvv':
      /* GV-2 (mockup v22 G8b): một việc "Trao đổi với PH · Meeting CX/GĐCN" → panel Trao đổi với PH (+ hai phần Meeting, khối giao việc); dòng gộp nhiều em giữ lưới lớp. */
      if (it.viecId && !it.con?.length) return <PanelBaoPhTvv key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} tenTiep={tenTiep} />;
      return <PanelPhoiHop key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'phoi_hop_sos':
      /* N91: dòng việc chính "SOS · {HV}" (GVCN hết việc con) → panel Tuyến của lượt (việc chính + mọi việc con). */
      if (it.key.startsWith('sos_cha:')) return <PanelViecChinhSos key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      return <PanelPhoiHop key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* GV-2 (B2, mockup v22 G8): Xếp lịch họp (BPXL) · Kết quả meeting (CX) — panel Meeting ba phần. */
    case 'meeting_xep_lich': case 'meeting_ket_qua':
      return <PanelMeeting key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* LPB-2a (N73, mockup v28 L3 / L4): BPXL Nhận thông tin · Chuyển lớp / Đổi GV. */
    case 'nhan_tin':
      return <PanelNhanTin key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* N152: bước của người khác trong tuyến — người xem được tuyến xem việc chỉ đọc. */
    case 'xem_viec':
      return <PanelXemViec key={it.key} it={it} onDong={onDong} />;
    /* N234 PR-C (mockup v40-b): Admin theo dõi Báo cáo PH — panel đợt ⇄ chi tiết lớp (cùng panel). */
    case 'bc_ph_dot':
      return <PanelTheoDoiBc key={it.key} it={it} onDong={onDong} />;
    case 'missing_data':
      /* R3-W2 (rà 24/11): mốc PA chưa có lịch — Nhập dự kiến thi = panel Chốt ngày thi của lộ trình · Xếp lịch MTn = panel Lịch MT (hàng chưa xếp có nút Xếp lịch). */
      /* MT-QUA-THI: MT sau ngày thi — cùng panel Lịch MT (dời tuần / xoá MT tại chỗ). */
      if ((it.key.startsWith('moc:') || it.key.startsWith('mt-thi:')) && it.cycleId) {
        if (it.kind === 'thi') {
          return <PanelChotNgayThi key={it.key} cycleId={it.cycleId} em={{ id: it.studentId!, ten: it.studentName }} lop={lop} duKien={null}
            onDong={onDong} onDaLam={doi} onTiep={onTiep} tenTiep={tenTiep} />;
        }
        return <StudentPlanPanel key={it.key} cycleId={it.cycleId} studentName={it.studentName} ratio={false} onClose={onDong} onDone={doi} />;
      }
      return <SuaThongTinMotEm key={it.key} studentId={it.studentId!} studentName={it.studentName} lop={lop} onClose={onDong} onDone={doi} />;
    case 'bo_sung_ho_so':
      return <PanelBoSungHoSo key={it.key} emIds={it.emIds ?? []} lop={(id) => it.emBoSung?.find((e) => e.id === id)?.lop ?? lop}
        ten={(id) => it.emBoSung?.find((e) => e.id === id)?.ten ?? ''} thieu={(id) => it.emBoSung?.find((e) => e.id === id)?.thieu ?? ''} onDong={onDong} onDaLam={doi} />;
    /* P9a: panel Xét lại tại chỗ — thanh Việc cần làm ở hồ sơ lớp · R3-T2 (rà 24/11): cả Công việc (trước "Xét lại ›" mở trang lớp, ~125 câu, mất danh sách). */
    /* CHOT-LO-TRINH-PANEL (v25, chủ SP duyệt 25/11): Chốt lộ trình làm tại chỗ ở khe 720 — trước "Cuối khoá ›" mở trang. Kỳ vọng: không panel này (28/11). */
    case 'chot_len_ft':
      return <PanelChotLoTrinh key={it.key} classId={it.classId!} maLop={it.classCode} onDong={onDong} onDone={onTaiLai} />;
    case 'no_owner':
      return it.thieuNguoi ? <PanelPhanCongMon key={it.key} it={it} onDong={onDong} onDaLam={doi} /> : <PanelChonPhuTrach key={it.key} it={it} onDong={onDong} onDaLam={doi} />;
    default:
      return null;
  }
}

/**
 * NHẬP ĐIỂM TẠI CHỖ (mockup M1 §2; OV-15b mockup 2 khung 1a): bảng điểm của lớp · lượt (`/classes/:id/diem-theo-luot/:luot`), lưới chung
 * `LuoiChamLop` chỉ cột của việc (`kns`) + "Cả lớp"; màn hẹp một kỹ năng một lúc (`MotKyNang`). Không đường ghi mới.
 */
/** R1-LUU-TIEP: bài còn thiếu của người xem trong lưới của việc (em + cột của việc) — 0 thì "Việc tiếp ›" nổi bật. */
const conBaiLuoi = (d: BangTheoLuot, chiAttempt: ReadonlySet<number> | null, kns: readonly string[] | null, homNay: string) => {
  const cuaViec = (a: number) => !chiAttempt?.size || chiAttempt.has(a);
  const cot = (k: string) => !kns || kns.some((x) => khopKn(k, x));
  if (d.ft) return d.ft.rows.filter((r) => cuaViec(r.attemptId) && !r.ngungHoc).flatMap((r) => r.cells).filter((c) => cot(c.skill) && conThieuFt(c)).length;
  return (d.thuong?.rows ?? []).filter((r) => cuaViec(r.attemptId))
    .flatMap((r) => r.skillSchedule.filter((x) => cot(x.skill) && oThuong(r, x.skill, homNay).trong)).length;
};

export function PanelNhapDiem({ it, onDong, onDaLam, quayLai, tuMo = false, onTiep = null, chiEmViec = false }: {
  it: Pick<WorkItem, 'classId' | 'luot' | 'kn' | 'studentId' | 'emIds' | 'tieuDe' | 'classCode' | 'contextLabel' | 'due'> & Partial<Pick<WorkItem, 'key' | 'phu' | 'kns'>>;
  onDong: () => void; onDaLam: () => void;
  /** OV-12e: mở từ panel số liệu — "← Danh sách". */
  quayLai?: { nhan: string; onClick: () => void };
  /** CV-LOI: trang tự mở (không con trỏ, không cuộn — CV-09). R1-BO-DAN-EXCEL: bỏ dán điểm từ Excel (chủ SP 26/10). */
  tuMo?: boolean;
  /** R1-LUU-TIEP: việc kế của danh sách (Công việc, Chấm Test, thanh việc lớp). */
  onTiep?: (() => void) | null;
  /** M6 6b-4 (Nhập hộ ở panel GV chấm quá hạn): chỉ hàng các em của dòng (`emIds`), không chỉ khi một em. 6c (#641 XM-2): lưới gọn như mockup —
   *  không cột Kết quả, không nút "Cả lớp" (cả lớp: link "lớp · lượt" ở đầu panel hoặc "Mở lưới lớp ở Lịch Test ›"). */
  chiEmViec?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const { data, error, reload, setData } = useApi<BangTheoLuot>(duongDiemTheoLuot(it.classId!, it.luot!), [it.classId, it.luot]);
  /* TOC-PUT #7: `daThay` = hàng vừa lưu đã thay bằng bản máy chủ trả (`thayDuLieu`) — khỏi tải lại lưới. */
  /* OV-15b: link "lớp · lượt" đổi panel này sang Nhập điểm cả lớp (cùng chỗ, không panel lồng panel); "‹ Việc" quay về việc. */
  const [caLop, setCaLop] = useState(false);
  /* Plan mục 4: kỹ năng VÀ tiêu đề giữ như lúc mở — tải lại sau khi lưu (việc còn môn khác) không đổi chữ đầu panel dưới tay người dùng. */
  const [kn] = useState(it.kn ?? null);
  const [kns] = useState(() => it.kns ?? (it.kn ? [it.kn] : null));
  /* CV-4 (mockup d1): "Nhập điểm · {lớp}"; panel số liệu (không lớp) giữ tên việc. */
  const [tieuDe] = useState(it.classCode ? t('Nhập điểm · {lop}', { lop: it.classCode }) : dich(it.tieuDe));
  /* OV-15b (mục 1, mockup 2 khung 1a / 2): lưới chung, chỉ cột của việc + Kết quả, con trỏ ở ô trống đầu. Việc một em: chỉ hàng em đó;
     "Cả lớp" mở mọi em + mọi cột. */
  const em = chiEmViec ? emCuaViec(it) : it.studentId !== null ? [it.studentId] : null;
  const chiAttempt = useMemo(() => (data && em
    ? new Set((data.ft?.rows ?? data.thuong?.rows ?? []).filter((r) => em.includes(r.studentId)).map((r) => r.attemptId)) : null), [data, em?.join()]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* GOPY-CON-BAI: lưu một ô không phải xong việc — báo `onDaLam` khi bài còn của việc (cùng số chân / "Việc tiếp ›") về 0. */
  const conBai = data && homNay ? conBaiLuoi(data, chiAttempt, kns, homNay) : null;
  const baoLuu = useXongViecCham(conBai, onDaLam);
  const daLuu = (daThay?: boolean) => { if (!daThay) reload(); baoLuu(); };
  /* OV-12e: đầu panel v3 — tên việc + chip hạn / link lớp · lượt (xem Điểm theo lớp, tách khỏi ô nhập). */
  /* CV-4 (mockup d1): mở từ Công việc → Hạn + Phụ trách ở khối đầu (`KhoiDauCham`), dòng phụ "lượt · L R" (nút mở Nhập điểm cả lớp — giữ). Panel số liệu giữ hạn ở đầu. */
  const tuCv = it.key !== undefined && 'mine' in it;
  const td = useTheoDoiViec('cham', tuCv ? khoaChamTheoDoi(it.key) : null);
  const dau = dauViec({
    han: !tuCv && it.due ? <ChipHan loai={LOAI_HAN_CUA_VIEC.score ?? 'nhap-diem'} han={it.due} /> : null,
    lop: tuCv ? null : it.classCode, ngCanh: (
      <button type="button" className="link text-left" onClick={() => setCaLop(true)}>
        {[dich((laViecChamCheo({ key: it.key ?? '' }) ? it.phu : it.contextLabel) ?? ''), tuCv ? (it as WorkItem).kyNang?.join(' ') : null].filter(Boolean).join(' · ')}
      </button>
    ),
  });
  if (caLop) {
    return <PanelNhapDiemLop classId={it.classId!} classCode={it.classCode} luot={it.luot} onDong={onDong} quayLai={{ nhan: t('Việc'), onClick: () => setCaLop(false) }} />;
  }
  return (
    <KhungPanel hd="nhap-diem" tieuDe={dich(tieuDe)} dau={dau} quayLai={quayLai} onDong={onDong} quyChe={data ? quyCheNhapDiem({
        /* GD-4b Q1/Q2/Q5/Q6/Q7/Q9/Q58: MT0 (kể cả lớp thường `thuong:mt0`) theo luật vắng Mock (chủ SP 14/11, #1619); dữ liệu đã nạp, không request thêm. */
        thuong: data.mode === 'ratio' || data.luot.ma === 'thuong:mt0', mt0: data.luot.ma === 'thuong:mt0' || data.luot.ma === 'mt:0',
        tuanThi: data.luot.tuanStart, homNay, han: it.due ?? data.luot.quaHan ?? null, nguongDat: data.thuong?.passThreshold ?? null, mtCu: data.luot.lichSu,
      }) : null}
      chan={chanViecTiep(onTiep, conBai === 0)}>
      {tuCv && <div className="pt-4"><KhoiDauCham it={it as WorkItem} theoDoi={td.o} /></div>}
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data ? <div className="pt-3"><Skeleton rows={6} /></div>
          : (
            <LuoiTrongPanel className="luoi-trong-panel -mx-4 px-2">
              <LuoiChamLop data={data} kind={null} kn={kn} onReload={daLuu} thayDuLieu={(f) => setData((d) => f(d!), true)} gon luoiGon anNutTao chiCot={kns} datConTro={!tuMo}
                nutCaLop={!chiEmViec} anKetQua={chiEmViec}
                chiAttempt={chiAttempt?.size ? chiAttempt : null} onHet={hetViec(onTiep)} />
            </LuoiTrongPanel>
          )}
      {td.nhatKy && <div className="pt-4">{td.nhatKy}</div>}
    </KhungPanel>
  );
}

/**
 * N91 + CV-2 (N113, mockup v30 d9): panel việc chính "SOS · {HV}" — CÙNG khối đầu panel mọi việc (Đang làm ⇄ Hoàn thành · Phụ trách · Hạn), ô Mô tả việc chính
 * bấm-là-sửa, rồi khối Tuyến (mọi việc con). Đường lưu riêng của việc chính (`/phoi-hop-sos/luot/:id/viec-chinh/*`) qua `thaoTac`; `GET /tuyen/phoi_hop/{lượt}` mang việc chính.
 */
function PanelViecChinhSos({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam?: () => void; onTiep?: (() => void) | null }) {
  const hn = useNgayNghiepVu().homNay ?? '';
  const { data, error, reload } = useApi<Tuyen>(`/tuyen/phoi_hop/${soCuaKhoa(it.key)}`, [it.key]);
  const [ban, setBan] = useState<ChaSos | null>(null);
  useEffect(() => setBan(null), [data]);
  const cha = ban ?? data?.cha ?? null;
  /* N244: ảnh Mô tả / Kết quả việc chính (`gv_sos`, id = lượt) — việc chính chưa đọc tệp cùng tuyến: hàng ảnh tự tải một lần khi mở (hai ô chung một request). */
  const anhMoTa = useAnhO({ ownerType: 'gv_sos', ownerId: cha?.attemptId ?? null, khoi: 'mo_ta', tenO: t('Mô tả') });
  const anhKq = useAnhO({ ownerType: 'gv_sos', ownerId: cha?.attemptId ?? null, khoi: 'ket_qua', tenO: t('Kết quả') });
  /* PTA 09/12 (#2801): mở từ dòng đã tải / Đang theo dõi / link việc con mà lượt không còn việc chính (N134: mọi việc con hệ thống bỏ khi điểm / mức SOS đổi)
     → nói lý do tại chỗ + làm mới Công việc để dòng cũ biến mất. */
  const hetCha = !!data && !data.cha;
  useEffect(() => { if (hetCha) invalidate('/my-work'); }, [hetCha]);
  /* XM #2660 (mockup v33 e3): người không sửa được việc chính (TVV, GV môn…) — chân "Chỉ xem · {GVCN}, Head, GĐCN hoặc QT làm" (máy chủ `chaSua` chặn; PR-38c: + GĐCN, QT theo N253 ②). */
  const chiXem = !!cha && !cha.coTheSua;
  const chan = { huy: { nhan: t('Đóng'), onClick: onDong },
    trai: chiXem ? <span className="text-[13px] text-faint">{t('Chỉ xem · {ai}, Head, GĐCN hoặc QT làm', { ai: cha?.phuTrach?.ten ?? 'GVCN' })}</span> : undefined, chinh: onTiep ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined };
  /* L17 (mockup v35 c1): tiêu đề = chip "SOS n" + "MTn – Tên HV" (tên là link hồ sơ); dòng phụ lớp · tuần thi (bỏ MTn đã lên tiêu đề).
     Mở ngoài Công việc (Đang theo dõi, Case, việc con) dòng không mang số MT / SOS / tuần → lấy từ việc chính máy chủ trả (`cha`). */
  const soMt = it.attemptNo ?? cha?.attemptNo ?? null, mucSos = it.sos ?? cha?.sos ?? null;
  /* Chủ SP 17/12: mở từ link chuông (dòng tối thiểu, chưa có tên HV) → tên + hồ sơ theo việc chính máy chủ trả (`cha.ten` = "SOS · {HV}"). */
  const tenHv = it.studentName || cha?.ten.replace(/^SOS · /, '') || '', hvId = it.studentId ?? cha?.studentId ?? null;
  const mt = soMt != null ? `MT${soMt}` : null;
  const dauSos = {
    ...dauViec({ em: null, lop: it.classCode, ngCanh: it.contextLabel?.replace(/^MT\d+(?: · )?/, '') || (cha?.tuanThi ? tuanLich(cha.tuanThi, hn) : null) }),
    tieu: <>{!!mucSos && <ChipSos muc={mucSos} dot={mt} ten={tenHv} />}
      <span>{mt && `${mt} – `}{hvId != null ? <Link className="text-slate-100 no-underline hover:underline" to={duongHoSoHocVien(hvId)}>{tenHv}</Link> : tenHv}</span></>,
  };
  const duong = (x: string) => `/phoi-hop-sos/luot/${cha?.attemptId}/viec-chinh/${x}`;
  const sau = (c: ChaSos) => { setBan(c); invalidate('/my-work'); return khoiCuaCha(c); };
  const thaoTac: ThaoTacKhoi = {
    suaHan: async (_g, han) => sau(await api.post<ChaSos>(duong('han'), { han, hanCu: cha?.hanChon ?? null })),
    /* K2-21: Hoàn thành → dòng "SOS · HV" đổi ngay (✓ như việc vừa làm); mở lại / Hoàn tác → `BaoDoiViec` (moLai) bỏ dấu dòng. */
    hoanThanh: async (_g, xong, nhanh) => { const k = sau(await api.post<ChaSos>(duong('hoan-thanh'), { ...(!xong && { hoanTac: true }), ...(nhanh && { nhanh }) })); if (xong) onDaLam?.(); return k; },
    /* N273 c19: Head đổi người phụ trách việc chính tại ô Phụ trách (null = theo luật) · Hoàn tác. */
    doiNguoi: async (_g, userId) => sau(await api.post<ChaSos>(duong('phu-trach'), { userId, phuTrachCu: cha?.phuTrachTay ? cha.phuTrach?.id ?? null : null })),
    hoanTacNguoi: async () => sau(await api.post<ChaSos>(duong('phu-trach/hoan-tac'))),
    /* PR SOS-chính: người theo dõi việc chính (`viec_theo_doi` loai 'sos'). */
    themTheoDoi: async (_g, ids) => sau(await api.post<ChaSos>(duong('theo-doi'), { userIds: ids })),
    boTheoDoi: async (_g, uid) => sau(await api.del<ChaSos>(duong(`theo-doi/${uid}`))),
  };
  return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={dich(it.tieuDe)} dau={dauSos} onDong={onDong} chan={chan}
      quyChe={{ chu: t('Hoàn thành việc chính không đóng việc con.') }}>
      <div className="flex flex-col gap-4 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !data ? <Skeleton rows={5} /> : <>
          {/* N251: việc chính đã bị dừng (N134 — mức SOS đổi) → MỘT dòng trạng thái, Tuyến của lượt vẫn đủ ngay dưới (không hộp chữ thay nội dung). */}
          {hetCha && <p role="status" className="m-0 text-[14px] font-semibold text-slate-300">{t('Đã dừng · SOS đã đổi')}</p>}
          {cha && <KhoiGiaoViec g={{ ...khoiCuaCha(cha), conMo: soBuocConMo(data) }} dat={() => {}} reload={reload} thaoTac={thaoTac} anChu />}
          {cha && (cha.moTa || cha.coTheSua || anhMoTa.coAnh) && <OChu anh={{ o: anhMoTa, coTheGo: () => cha.coTheSua }} nhan={t('Mô tả việc chính')} chu={cha.moTa} suaDuoc={cha.coTheSua} tran={TRAN_CHU_DAI} placeholder={t('Cần làm gì, lưu ý gì')}
            onLuu={async (moTa) => { sau(await api.post<ChaSos>(duong('mo-ta'), { moTa: moTa || null, moTaCu: cha.moTaTuDong ? null : cha.moTa })); }} onTaiLai={reload} />}
          {/* E1 (mockup v33 e1): Case & phương án theo kỹ năng — sau Mô tả, trước Kết quả. */}
          {cha?.cases && <KhoiCasePa cases={cha.cases} nhanLuot={data?.tieuDe.replace(/^Phối hợp SOS · /, '') ?? null} gapSan />}
          {/* CV-M2b (mockup v30 d9): Kết quả / ghi chú việc chính — bấm là sửa; máy chủ trả phần đổi. */}
          {cha && (cha.ketQua || cha.coTheSua || anhKq.coAnh) && <OChu xong={cha.trangThai === 'xong'} anh={{ o: anhKq, coTheGo: () => cha.coTheSua }} nhan={t('Kết quả / ghi chú')} chu={cha.ketQua?.noiDung ?? null} suaDuoc={cha.coTheSua} tran={TRAN_CHU_DAI} luc={cha.ketQua?.suaLuc ?? null}
            placeholder={t('Ghi kết quả, ghi chú')} onTaiLai={reload} onLuu={async (noiDung) => {
              const r = await api.put<{ ketQua: ChaSos['ketQua'] }>(`/giao-viec/sos/${cha.attemptId}/chu`, { khoi: 'ket_qua', noiDung, noiDungCu: cha.ketQua?.noiDung ?? '' });
              setBan({ ...cha, ketQua: r.ketQua });
            }} />}
          <TuyenViec g={cha ? khoiCuaCha(cha) : null} tuyen={data} anCha anCase />
          {/* PR SOS-chính (mockup v30 d9, N87): "+ Thêm việc con" dưới Tuyến — việc tay gắn việc chính (`chaLoai` 'sos'). */}
          {cha && <MucViecCon g={khoiCuaCha(cha)} chaLoai="sos" onDoi={reload} coTuyen uuTien={data?.nguoiIds} />}
          {cha && <BinhLuanViec loai="sos" id={cha.attemptId} />}
          {cha && (() => { const ls = dongLichSuGiao(khoiCuaCha(cha), hn).sort((a, b) => b.luc.localeCompare(a.luc)); return (
            <LichSuGap menu muc so={ls.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
              <DsLichSu dong={ls.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
            </LichSuGap>
          ); })()}
        </>}
      </div>
    </KhungPanel>
  );
}
/** Việc chính SOS → dáng khối việc chung (chỉ các trường khối đầu panel đọc). */
const khoiCuaCha = (c: ChaSos): KhoiGv => ({
  loai: 'phoi_hop', id: c.attemptId, tieuDe: c.ten, studentId: c.studentId, mo: c.trangThai === 'mo', branchId: c.branchId ?? null,
  phuTrach: c.phuTrach ? [c.phuTrach] : [], macDinh: c.phuTrachLuat ? [c.phuTrachLuat] : [], duocGiao: !!c.phuTrachTay, giaoBoi: null, giaoLuc: null,
  han: c.han, hanMacDinh: c.hanMacDinh, hanChon: c.hanChon, coTheSuaHan: c.coTheSua,
  theoDoi: (c.theoDoi ?? []).map((x) => ({ ...x, nguon: 'tay', vai: null })), toiTheoDoi: false, coTheDoiNguoi: !!c.coTheDoiPhuTrach, coTheSuaTheoDoi: c.coTheSua,
  hoanTacDuoc: !!c.coTheDoiPhuTrach, moTa: null, coTheSuaMoTa: false, viecCon: c.viecCon ?? [], quanViecCon: !!c.quanViecCon,
  lichSu: c.lichSu.map((l) => ({ ...l, truong: l.truong === 'hoan_thanh' ? 'xong' : l.truong, cuTen: l.cuTen ?? l.ten ?? null, moiTen: l.moiTen ?? l.ten ?? null })),
  /* XM #2660 (e3): không sửa được → không vẽ nút Đang làm (chỉ còn dấu Hoàn thành khi đã xong). */
  hoanThanh: c.coTheSua || c.trangThai !== 'mo' ? { xong: c.trangThai !== 'mo', coThe: c.coTheSua } : null, conMo: c.conMo,   // N273 c2: tự xong cũng "Mở lại" được
  ketQua: c.ketQua ?? null,   // RC09 (PR-36): chân panel biết đã ghi Kết quả → nút chính "Hoàn thành" (khối `anChu` không vẽ ô Kết quả)
});

type GvLop = {
  programmeCode: string | null;
  core: { userId: number; name: string }[]; bySkill: { skill: string; userId: number; name: string }[];
  candidates: { id: number; name: string; classCount: number; skills?: string[] }[];
  /** SUA-NO-RA: phiên bản phân công lúc đọc — gửi kèm khi lưu, người khác vừa đổi → 409. */
  phienBan?: string;
};

/**
 * CV-LOI (02 mục 4.7 A13, CV-07, ảnh v4-2): Case chưa có người phụ trách vì lớp thiếu GV môn của Case (hoặc thiếu GVCN) — MỘT ô cho đúng chỗ thiếu,
 * không mở phân công cả lớp. Gửi phân công đang có + ô đó qua đường sẵn có (`PUT /classes/:id/teachers`, máy chủ kiểm luật phân công); máy chủ gán chủ
 * Case cùng giao dịch (`ganChuCaseThieu`) → dòng việc hết. Lỗi luật: chữ máy chủ dưới ô, giữ lựa chọn.
 */
function PanelPhanCongMon({ it, onDong, onDaLam }: { it: WorkItem; onDong: () => void; onDaLam: () => void }) {
  const toast = useToast();
  const mon = it.thieuNguoi?.mon ?? null;
  const { data, error, reload } = useApi<GvLop>(`/classes/${it.classId}/teachers`, [it.classId]);
  const [chon, setChon] = useState<number | ''>('');
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const nhan = mon ? t('GV {mon}', { mon: tenMon(data?.programmeCode ?? null, mon) }) : t('GVCN');
  /* GV dạy được môn thiếu lên đầu (hồ sơ GV có kỹ năng đó). */
  /* SUA-NO-RA: người khác vừa giao ô này (409 → tải lại) → việc đã xong, không cho giao đè. */
  const daGiao = mon ? data?.bySkill.find((b) => b.skill === mon) : data?.core[0];
  const nguoi = [...(data?.candidates ?? [])].sort((a, b) => Number(!!mon && !!b.skills?.includes(mon)) - Number(!!mon && !!a.skills?.includes(mon)));
  const giao = async () => {
    if (!data || daGiao) return;
    if (chon === '') { setLoi(t('Chọn giáo viên')); return; }
    setBusy(true); setLoi(null);
    try {
      const slots = [
        ...data.core.map((c) => ({ userId: c.userId, skill: null, isCore: true })),
        ...data.bySkill.map((b) => ({ userId: b.userId, skill: b.skill, isCore: false })),
        mon ? { userId: chon, skill: mon, isCore: false } : { userId: chon, skill: null, isCore: true },
      ];
      const kq = await api.put<{ lo?: number | null }>(`/classes/${it.classId}/teachers`, { slots, phienBan: data.phienBan });
      invalidate('/classes'); invalidate('/cases');
      /* P1-05 (AUDIT-2111): máy chủ trả khoá `lo` → Hoàn tác như lưu phân công lớp. */
      if (kq?.lo != null) {
        toast.hoanTac(t('Đã phân công {nhan}', { nhan }), () => {
          api.post('/phan-cong/hoan-tac', { lo: kq.lo })
            .then(() => { invalidate('/classes'); invalidate('/cases'); invalidate('/my-work'); toast.push('ok', t('Đã hoàn tác')); onDaLam(); })
            .catch((e: any) => toast.push('error', e?.message ?? t('Không hoàn tác được')));
        });
      } else toast.push('ok', t('Đã phân công {nhan}', { nhan }));
      onDaLam();
    } catch (e: any) {
      setLoi(e?.message ?? t('Không lưu được'));
      /* SUA-NO-RA (CV-LOI-a): người khác vừa đổi phân công lớp → tải lại bức tranh mới, GIỮ người đang chọn để bấm Giao lại. */
      if (e instanceof ApiError && e.status === 409) reload();
    } finally { setBusy(false); }
  };
  return (
    <KhungPanel tieuDe={dich(it.tieuDe)} onDong={onDong} quyChe={quyChePhanCong()}
      dau={dauTuViec(it, it.contextLabel)}>
      {it.reason && <p className="m-0 pt-3 text-sm text-slate-300">{dich(it.reason)}</p>}
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data ? <div className="pt-3"><Skeleton rows={3} /></div>
          : (
            <div className="flex flex-col gap-3 pt-3">
              {daGiao && <p className="m-0 text-sm text-slate-300" role="status">{mon ? t('Môn này vừa được giao cho {ten}.', { ten: daGiao.name }) : t('Lớp vừa có GVCN: {ten}.', { ten: daGiao.name })}</p>}
              <Truong nhan={nhan} batBuoc loi={daGiao ? null : loi} as="div">
                <ChonNguoi nhom="giao_vien" choToi={false} choNgoai={false} ariaLabel={t('{nhan}: chọn giáo viên', { nhan })} choTrong={t('— Chưa chọn —')}
                  ds={nguoi.map((g) => ({ id: g.id, ten: g.name, phu: phuGv(g) }))} value={chonNguoi(chon, nguoi, (g) => phuGv(g))}
                  onChange={(v) => { setChon(v?.kieu === 'tai_khoan' ? v.id : ''); setLoi(null); }} />
              </Truong>
              <div>
                <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !!daGiao} onClick={() => void giao()}>{busy ? t('Đang lưu…') : t('Giao')}</button>
              </div>
            </div>
          )}
    </KhungPanel>
  );
}

/**
 * R1-NO-CU (D17): "Chọn người phụ trách" — lớp đủ người mà Case vẫn trống (dữ liệu cũ). Cùng hộp với "Đổi người…" ở Ngăn Case (`DoiNguoiPhuTrach`);
 * lưu xong dòng việc hết (cùng nguồn `caseChuaCoNguoi`). Không đổi được (em đã rời lớp, không có ứng viên, không quyền) → nói lý do + hồ sơ em.
 */
function PanelChonPhuTrach({ it, onDong, onDaLam }: { it: WorkItem; onDong: () => void; onDaLam: () => void }) {
  const { data, error, reload } = useApi<CaseDetail>(`/cases/${it.caseId}`, [it.caseId]);
  return (
    <KhungPanel tieuDe={dich(it.tieuDe)} onDong={onDong} quyChe={quyChePhanCong()}
      dau={dauTuViec(it, it.contextLabel)}>
      {it.reason && <p className="m-0 pt-3 text-sm text-slate-300">{dich(it.reason)}</p>}
      {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
        : !data ? <div className="pt-3"><Skeleton rows={3} /></div>
          : (
            <div className="flex flex-col gap-3 pt-3">
              <p className="m-0 text-sm text-slate-300">{tenNganCase(data)} · {data.owner ? t('phụ trách: {ten}', { ten: data.owner }) : t('Chưa có người phụ trách')}</p>
              {data.doiChu?.duoc
                ? <DoiNguoiPhuTrach caseId={data.id} ownerCu={data.ownerUserId ?? null} ungVien={data.doiChu.ungVien} onXong={() => { onDaLam(); onDong(); }} onTaiLai={reload} />
                : (
                  <p className="m-0 text-sm text-slate-300" role="status">
                    {t('Chưa chọn được người ở đây — mở hồ sơ HV.')}{' '}
                    <Link className="link" to={it.href}>{t('Hồ sơ HV ›')}</Link>
                  </p>
                )}
            </div>
          )}
    </KhungPanel>
  );
}

/** OV-12h: Phối hợp SOS của lớp (lượt chưa xong) tại chỗ — cùng thẻ lượt / form Xác nhận của hồ sơ lớp; meeting CX có hạn 5 ngày. */
/**
 * PHOI-HOP-V2 (mockup #1368 K1–K3) + YT-b (mockup v19 B1–B2): panel một dòng (lớp × việc) — CHỈ em cần làm: GVCN `Học viên · Cần làm`, TVV `Học viên · GVCN gửi · Trao đổi với PH`, xác nhận tại dòng.
 * `phoi_hop_tvv`: việc TVV sau Meeting CX của lớp (cả việc đã báo — `includeDone`). MỘT request khi mở panel.
 */
function PanelPhoiHop({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const tvv = it.group === 'phoi_hop_tvv';
  /* `includeDone`: em vừa xong việc cuối của lượt vẫn ở lại tại dòng (nền xanh, Hoàn tác) tới khi đóng panel — một lớp, một request.
     ponytail: giữ includeDone (đọc cả lượt đã xong) chỉ để dòng vừa lưu không mất; bỏ được nếu giữ ảnh dòng ở trình duyệt. */
  /* GV-2 (N58): một việc Phối hợp (`phoi_hop_viec:<id>` — việc đã giao / một em) → khối giao việc đầu thân + thẻ Phối hợp CỦA EM (người được giao không cần quyền xem cả lớp). */
  /* N238: việc con đã xong (`phoi-hop-giao-xong:`) mở lại CÙNG panel một việc — thẻ của em + Tuyến của lượt. */
  const mot = (it.key.startsWith('phoi_hop_viec:') || it.key.startsWith('phoi-hop-giao-xong:')) && it.viecId ? it.viecId : null;
  const gv = useGiaoViec('phoi_hop', mot);
  /* YT-3 (mockup v30 d10, N126 ①; N137 bản sửa): panel MỘT việc con có khối Tuyến của lần lên SOS (bấm được, KHÔNG khối việc chính) + việc con của việc này thành bước. Tải khi mở. */
  const { data, error, reload } = useApi<{ rows: CoordTurn[]; chiViec?: boolean; chuoiTuyen?: Record<number, TomTuyen> }>(mot && it.studentId ? `/students/${it.studentId}/phoi-hop-sos` : `/classes/${it.classId}/phoi-hop-sos?includeDone=1`, [it.classId, mot]);
  const ten = tvv ? t('Trao đổi với PH · Meeting CX/GĐCN') : dich((it.tieuDe ?? '').split(' · ')[0] || t('Phối hợp SOS'));   // rà 03/12: dòng dựng từ bước Tuyến cũ có thể thiếu tiêu đề
  const { homNay } = useNgayNghiepVu();
  /* GD-4b Q53 / Q54 / Q62: dòng Meeting CX/GĐCN → câu Meeting (TVV nhận việc báo PH); dòng khác → câu Xác nhận. "Bỏ" chọn ở từng em → vào ⓘ. */
  const ngayHan = useNgayHan();
  const han = it.due ? ngayHan(it.due) : null;
  const qc = tvv ? quyChePhoiHopTvv(han) : { ...quyChePhoiHopSos(/meeting/i.test(it.tieuDe ?? '') ? 'meeting' : 'xac-nhan', han), chiTiet: quyChePhoiHopSos('bo', null).chu };
  const n = it.con?.length ?? it.count ?? 1;
  /* PTA rà #2618 (mockup v30 d10 + N97): panel MỘT việc con — không khối HV (tên · SOS · Trượt đã ở Mô tả việc chính); "Bỏ việc…" / "Đưa lại Cần xử lý" vào ⋯ đầu panel. */
  const [bo, setBo] = useState(false);
  const toast = useToast();
  const viec1 = mot && data ? data.rows.flatMap((r) => r.actions.map((a) => ({ a, r }))).find((x) => x.a.id === mot) ?? null : null;
  const lam1 = !!viec1 && (viec1.a.lamDuoc ?? viec1.r.canAct);
  /* T4: dòng dựng từ bước Tuyến (hồ sơ HV / lớp) không mang lượt — lấy lượt từ thẻ Phối hợp của em vừa tải. */
  const luot = it.attemptId ?? viec1?.r.attemptId ?? null;
  const tuyenCon = useApi<Tuyen>(mot && luot != null ? `/tuyen/phoi_hop/${luot}` : null, [mot, luot]);
  const daDoi1 = () => { invalidate('/tuyen'); reload(); gv.reload(); onDaLam(); };   // N170: Bỏ / Khôi phục / Đề nghị bỏ đổi bước Tuyến đang mở ở hồ sơ · N179 ①: Đề nghị bỏ / Rút đổi Hạn (tạm dừng) → tải lại khối Hạn
  const moLai1 = async (khoiPhuc = false) => {
    try { await api.post(`/phoi-hop-sos/${mot}/mo-lai`); toast.push('ok', khoiPhuc ? t('Đã khôi phục') : t('Đã đưa lại Cần xử lý')); invalidate('/my-work'); daDoi1(); } catch (e: any) { toast.push('error', e.message); }
  };
  const nhanBo1 = viec1 ? nhanBo(viec1.a) : null;   // N170: việc hệ thống sinh → "Đề nghị bỏ…" (Head duyệt)
  const mucBo1 = nhanBo1 ? [{ key: 'bo', nhan: nhanBo1, onChon: () => setBo(true) }] : [];
  const mucMot = !viec1 || !lam1 ? [] : viec1.a.status === 'done'
    ? [{ key: 'mo-lai', nhan: t('Đưa lại Cần xử lý'), onChon: () => void moLai1() }, ...mucBo1]
    : viec1.a.status === 'pending' ? mucBo1
    : khoiPhucDuoc(viec1.a) ? [{ key: 'khoi-phuc', nhan: t('Khôi phục'), onChon: () => void moLai1(true) }] : [];   // N165: mở từ bước ✕ của Tuyến (Meeting thi gần)
  /* YT-3 (N91): panel MỘT việc con (`phoi_hop_viec:`) — dòng phụ là HV · lớp (không "1 HV cần làm"); hạn đã ở khối Hạn của khung chung. */
  const dau = mot ? { ...dauViec({ em: it.studentId ? { id: it.studentId, ten: it.studentName } : undefined, lop: it.classCode }),
    ghim: mucMot.length ? <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={mucMot} /> : undefined } : dauViec({
    /* PR-38c: hạn ở khối Phụ trách · Hạn chỉ xem (`xemCua`) — không lặp chip ở dòng phụ. */
    ngCanh: <><Link className="ten-ho-so" to={`/hoc-vien/lop/${it.classId}?tab=y-thuc&sub=phoi-hop`}>{it.classCode}</Link>{` · ${tvv ? t('{n} HV cần báo', { n }) : t('{n} HV cần làm', { n })}`}</>,
  });
  return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={ten} dau={dau} onDong={onDong} quyChe={data?.rows.some((r) => r.canAct && !r.summary.complete) ? qc : null}
      chan={{
        huy: null,
        /* YT-b (mockup v19 B1–B2, XM-1 duyệt): panel chỉ còn em cần làm — việc đã làm xem / sửa ở hồ sơ lớp › Phối hợp SOS. */
        /* T4: dòng dựng từ bước Tuyến không có lớp → không link "/hoc-vien/lop/null". */
        trai: it.classId == null || error || data?.chiViec ? undefined : <Link className="link text-sm font-semibold max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center" to={`/hoc-vien/lop/${it.classId}?tab=y-thuc&sub=phoi-hop`}>{tvv ? t('Đã báo · hồ sơ lớp ›') : t('Đã làm · hồ sơ lớp ›')}</Link>,
        /* GD-4d: hết em cần làm → "Việc tiếp ›" thành nút chính (lưu đã ở từng dòng). */
        chinh: onTiep ? <button type="button" className={data && !data.rows.some((r) => r.canAct && !r.summary.complete) ? 'btn btn-primary min-h-[44px] sm:min-h-0' : 'btn min-h-[44px] sm:min-h-0'} onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined,
      }}>
      <div className="flex flex-col gap-3 pt-2">
        {bo && viec1 && <FormBo id={viec1.a.id} tvv={null} deNghi={viec1.a.boThang === false} onDong={() => setBo(false)} onXong={() => { setBo(false); daDoi1(); }} />}
        {viec1?.a.deNghiBo && viec1.a.status === 'pending' && <TheDeNghiBo a={viec1.a} onXong={daDoi1} />}
        {/* PTA rà #2618 (mockup d10): "Mô tả việc con" điền sẵn phần việc của vai (bấm là sửa). */}
        {gv.g && <KhoiGiaoViec g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={onDaLam} tenHv={mot ? it.studentName : undefined} moTaMacDinh={viec1 ? `${viec1.a.name}.` : undefined} />}
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
          : !data ? <Skeleton rows={4} />
          /* TUYEN-2 (mockup v27 T5): cột Tuyến (chuỗi chấm + Đang ở) + khay em — chuỗi đi cùng GET Phối hợp lớp (0 request thêm). */
          : mot ? null
          : <BangPhoiHop anHan={!!mot} turns={data.rows} chuoi={mot ? null : data.chuoiTuyen ?? null} che={tvv ? { loai: 'tvv' } : { loai: 'gvcn', khoa: it.phoiHop?.khoa ?? '' }} chiEm={it.studentId} lop={it.classCode ?? undefined}
              onChanged={() => { reload(); onDaLam(); }} />}
        {mot && tuyenCon.data && <TuyenViec g={gv.g} tuyen={tuyenCon.data} anCha />}
        {mot && gv.g && <MucViecCon g={gv.g} onDoi={gv.reload} coTuyen />}
        {/* N251: việc lẻ đủ Bình luận + Nhật ký như mọi panel việc. */}
        {mot && gv.g && <BlNhatKy g={gv.g} />}
      </div>
    </KhungPanel>
  );
}
