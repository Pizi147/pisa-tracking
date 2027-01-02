import { lazyHop } from '../../ui/lazyHop.tsx';
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { LuoiTrongPanel } from '../../ui/LuoiTrongPanel.tsx';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BaoDuongCha, DauViecCongViec, HienLaiPanel, KhungPanel, NUT_DONG, NhapViec, QuayLaiPanel, Truong } from '../../ui/KhungPanel.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { ChipHan, HanViecXong } from '../../ui/Nhan.tsx';
import { BaoHoanTacCase, ViecVuaLuu, dauViec } from '../../ui/KhuonViec.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { bacDu, duongHoSoHocVien, khoaGopCua, tenBuocHien, tenBuocSos, tenViecDu } from '@shared/domain/index.ts';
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
import type { KhoiGv, ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { KhuonThan } from './KhuonThan.tsx';
import { chiXemAi } from './KhoiEmBaoPh.tsx';
import { TuyenViec } from './MucViecCon.tsx';
import { MoCaseTaiCho } from './KhoiCasePa.tsx';
import { ThanhCanLam } from './ThanhCanLam.tsx';
import { SosTruoc } from '../yThuc/DongTuyenHs.tsx';
import { chiConCase } from '../yThuc/KhoiViecChinh.tsx';
import type { ChaSos } from '../yThuc/kieu.ts';
import { LuoiChamLop, duongCham, duongDiemTheoLuot, type BangTheoLuot, type Cham } from '../cham/LuoiChamLop.tsx';
import { LuoiNhung } from '../test/lichTest/LuoiNhung.tsx';
import { khopKn } from '../cham/LuoiFT.tsx';
import { oThuong } from '../cham/LuoiThuong.tsx';
import { CaseLo } from './CaseLo.tsx';
import { PanelXetKyVong } from './PanelXetKyVong.tsx';
import { tenBoEm } from './DanhSachViec.tsx';
import { KHOA_CHAM_SPEAKING, conThieuFt, demBaiViec, LOAI_HAN_CUA_VIEC, duongLichTest, emCuaViec, laViecChamCheo, tenMon, tuanLich, quyCheNhapDiem, quyChePhanCong, quyChePhoiHopSos, quyChePhoiHopTvv } from '@shared/domain/index.ts';
import { PanelChamSpeaking } from './PanelChamSpeaking.tsx';
import { ViecKhacHv } from './ViecKhacHv.tsx';
import { CaseKhacViec, TrongViecKhac } from './CaseKhacViec.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { soCuaKhoa } from './lamTaiCho.ts';
import { PanelTraLai } from './PanelTraLai.tsx';
import type { CoordTurn } from '../yThuc/kieuPhoiHop.ts';
import type { TomTuyen, Tuyen } from '../yThuc/kieu.ts';
import { KhoiTuyen, MoViecBuoc, soBuocConMo } from '../yThuc/KhoiTuyen.tsx';
import { DaiChoBoLuot, coChoBo } from '../yThuc/KhoiTuyen.tsx';
import { KhoiChonBuoc, KhoiDoiBuoc, MucDoiBuoc, NutLuuDoiBuoc, NutMoTuyen, useChonBuoc, useDoiBuoc, type VuaLuu } from '../yThuc/KhoiChonBuoc.tsx';
import { BangPhoiHop, FormBo, TheDeNghiBo, khoiPhucDuoc, nhanBo } from '../yThuc/BangPhoiHop.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { DsEmBanGiao } from '../classes/banGiaoChung.tsx';
import { ghiViecMo } from '../../lib/hdNgCanh.ts';
import { BaoDoiViec, HangDaGiao, useGiaoViec } from './KhoiGiaoViec.tsx';
import { BocThan, HangHoanThanh, ThanViec, chanViec, type ChiXem, type KhungCuaViec } from './KhungViecChung.tsx';
import { KhoiDauCham, PanelNhapDiemTuan, hetViec, useXongViecCham } from './PanelNhapDiemTuan.tsx';
import { KhoiTheoDoiCase, caseCuaViec } from './KhoiTheoDoiCase.tsx';
import { khoaChamTheoDoi, useTheoDoiViec, type LoaiNhac } from './theoDoiViec.tsx';
import { HangVuaSinh, cuaMuc, useVuaSinhCua } from './HangVuaSinh.tsx';
import { MoBuocTaiCho } from './MoBuocTaiCho.tsx';
import { chipNguon, dauTuViec } from './dauPanelViec.tsx';
import { PanelXemViec } from './PanelXemViec.tsx';
import { PanelTheoDoiBc } from './PanelTheoDoiBc.tsx';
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
  return useContext(MoViecBuoc) ? <NganViec {...p} /> : <MoBuocTaiCho nhan={tenBoEm(p.it)} khoa={p.it.key} onDong={p.onDong}><NganViec {...p} /></MoBuocTaiCho>;
}
function NganViec(p: PropsViec) {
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
  const baoDoi = useContext(BaoDoiViec), kv = useContext(CaseKhacViec);
  /* Đợt 60b: Case vừa mở lại / vừa hoàn tác chốt → danh sách tải lại một lần; là Case của chính việc này thì dòng bỏ ✓. */
  const cv = useContext(ViecVuaLuu);
  const caseVeMo = (id: number) => {
    const cua = id === caseViec;
    if (cua) cv?.bao(null);
    else if (kv) kv.lam(id);
    if (baoDoi && (cua || !kv)) baoDoi({ loai: 'dong', id: 0, han: p.it.due ?? null, taiLai: true, moLai: cua });
  };
  /* Nút vừa bấm ("Xem Case" / ‹) ẩn theo lớp của nó — focus sang lớp vừa hiện, người dùng bàn phím không mất chỗ. */
  const lopViec = useRef<HTMLDivElement>(null);
  const lopCase = useRef<HTMLDivElement>(null);
  const { xong, nguoiXong, phuTrachNay, daGiaoCho } = p.it;
  /* Đợt 42e: việc vừa sinh. Hoàn tác xong thì về khung trước (việc còn đó), không có thì đóng. */
  const sinh = useVuaSinhCua(key), ve = useContext(QuayLaiPanel), moLai = useContext(MoViecBuoc), hetSinh = useRef(p.onDong);
  hetSinh.current = ve && !cuaMuc(sinh, ve.khoa ?? '') ? ve.onClick : sinh?.tu && moLai?.({ loai: '', id: 0, khoa: sinh.tu }) || p.onDong;
  const tinGiao = useMemo(() => (sinh ? <HangVuaSinh m={sinh} dang={key} onHet={() => hetSinh.current()} /> : daGiaoCho ? <HangDaGiao ten={daGiaoCho} /> : null), [sinh, key, daGiaoCho]);
  const khacHv = useMemo(() => <ViecKhacHv it={p.it} />, [p.it]);
  const toi = useSession().session?.user?.fullName ?? null;
  const toiId = useSession().session?.user?.id;
  const chiXem = useMemo(() => xemCua(p.it, toi, toiId), [p.it, toi, toiId]);
  const dauXong = useMemo(() => (xong ? <HangHoanThanh xong={xong} nguoi={nguoiXong} nay={phuTrachNay} /> : null), [xong, nguoiXong, phuTrachNay]);
  const truoc = useRef(dangXemCase);
  useEffect(() => {
    if (truoc.current === dangXemCase) return;   // chỉ khi đổi lớp — mở panel (kể cả StrictMode chạy effect hai lần) không giành focus (CV-09)
    truoc.current = dangXemCase;
    (dangXemCase ? lopCase : lopViec).current?.querySelector<HTMLElement>('section[tabindex]')?.focus();
  }, [dangXemCase]);
  return (
    <BaoHoanTacCase.Provider value={caseVeMo}><NhapViec khoa={p.it.key} cu={khoaGopCua(p.it)}>   {/* N272 a3: nhóm còn một HV đổi khoá `gop:…` → `action:…` — nháp cũ theo sang */}
      <HienLaiPanel.Provider value={dangXemCase ? xem.lui : null}>
        <XemCaseViec.Provider value={caseViec !== null ? () => xem.vao('case') : null}><MoCaseTaiCho.Provider value={(id) => { if (!kv?.mo(id, true)) xem.vao(`case-${id}`); }}>
          <div ref={lopViec} hidden={dangXemCase}>
            <HanViecXong.Provider value={xong ? { han: p.it.due ?? null } : null}><BocThan k={khungCua(p.it)} xem={chiXem} onXoa={p.onDong} dau={dauXong} tin={tinGiao} khoa={!!p.it.chiXem} cuoi={khacHv}><KhoiTheoDoiCase caseId={caseCuaViec(p.it)}><PanelMotViec {...p} /></KhoiTheoDoiCase></BocThan></HanViecXong.Provider>
          </div>
        </MoCaseTaiCho.Provider></XemCaseViec.Provider>
      </HienLaiPanel.Provider>
      {dangXemCase && (
        <div ref={lopCase}>
          <TrongViecKhac cua={caseKhac ? Number(caseKhac) : null}><NganCase caseId={caseId} viecBanDau={{ loai: 'case' }} paViec={p.it.paId ?? null} tuSos={!!caseKhac} hocVien={p.it.studentId !== null ? p.it.studentName : null} lop={p.it.classCode} onClose={p.onDong} onChanged={(paId) => {
            /* Đợt 42a: Case mở từ Tuyến là việc khác — việc đang mở chưa chắc xong: tải lại danh sách, không ghi "✓ Xong" cho nó. N552: dòng của đúng Case đó mới ✓. */
            if (caseKhac && kv) kv.lam(Number(caseKhac));
            else if (caseKhac && baoDoi) baoDoi({ loai: 'dong', id: 0, han: p.it.due ?? null, taiLai: true });
            else if (paId == null || p.it.paId == null || paId === p.it.paId) p.onDaLam();
          }}
            veNguon={{ nhan: tenBoEm(p.it), onClick: xem.lui }} /></TrongViecKhac>
        </div>
      )}
    </NhapViec></BaoHoanTacCase.Provider>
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
  return error ? null : <KhoiTuyen tuyen={data} />;
}
/**
 * PR-38c (N251, chủ SP 16/12 chỉ xem, không migrate): việc không có bản ghi giao việc — khối Phụ trách · Hạn từ dòng Công việc + Bình luận theo khoá sẵn có.
 * Không Bình luận khi việc không có id số (Theo dõi BC đợt — [XM] cột khoá chữ).
 */
/** Dòng lớp của `PanelPhoiHop` (không phải việc lẻ / việc chính SOS / việc Meeting một HV) — cùng điều kiện rẽ nhánh ở `PanelMotViec`. */
const laDongLopPh = (it: WorkItem) => (it.group === 'phoi_hop_sos' && !it.key.startsWith('sos_cha:') && !it.key.startsWith('phoi_hop_viec:') && !it.key.startsWith('phoi-hop-giao-xong:'))
  || (it.group === 'phoi_hop_tvv' && !it.viecId);
/** Đợt 3 · Việc 8 (N294 ③): dòng nhắc có khuôn theo khoá — khoá đúng mẫu máy chủ (`viecCua`); khoá khác (dòng Đã hoàn thành…) giữ khung chỉ xem. */
const KHOA_NHAC: [WorkItem['group'], LoaiNhac, RegExp][] = [['khai_bac', 'khai_bac', /^khai_bac:\d+$/], ['ky_vong_dau_ra', 'ky_vong', /^kyvong:\d+$/],
  ['bc_ph_dot', 'bc_ph_dot', /^bc-dot:\d+:/], ['no_owner', 'no_owner', /^owner:\d+$/],
  /* Đợt 7 · Việc 1: dòng nhắc MT (Xếp lại MT trùng tuần · Xếp lại lịch · MT sau ngày thi · Nhập dự kiến thi). `moc:` chỉ mốc thi — Xếp lịch MT có khung giao riêng. */
  ['missing_data', 'mt_trung', /^mt-trung:\d+:/], ['missing_data', 'xep_lai_vang', /^xep-lai-vang:\d+:/],
  ['missing_data', 'mt_thi', /^mt-thi:\d+$/], ['missing_data', 'thieu_mt', /^thieu-mt:\d+$/], ['missing_data', 'du_kien_thi', /^moc:\d+$/]];
const nhacCua = (it: WorkItem) => KHOA_NHAC.find(([g, l, re]) => g === it.group && re.test(it.key) && (l !== 'du_kien_thi' || it.kind === 'thi'));
function xemCua(it: WorkItem, toi: string | null, toiId?: number): ChiXem | null {
  const thi = it.group === 'missing_data' && it.kind === 'thi' && it.key.startsWith('moc:');
  /* Dòng lớp Phối hợp SOS / Meeting CX (GVCN, nhiều HV): chưa giao — Phụ trách · Hạn chỉ xem; việc lẻ đã có khối giao (`useGiaoViec`). Khoá lớp × khoá chữ → không Bình luận ([XM] như khoá ghép). */
  const lopPh = laDongLopPh(it);
  /* Đợt 71g (K8): Bàn giao GVCN / GVBM đã xong mà khung của lớp đã sang lần chuyển sau — khối đầu chỉ xem + Tuyến của đúng lần chuyển, không Bình luận (khung dùng lại). */
  const bgXong = !it.khungViec && /^ban-giao-xong:gv(?:cn|bm):/.test(it.key);
  const nhac = nhacCua(it);
  if (!['ky_vong_dau_ra', 'bc_ph_dot', 'khai_bac', 'no_owner'].includes(it.group) && !thi && !lopPh && !nhac && !bgXong) return null;
  const pt = it.mine ? toi ?? '' : it.owner ?? (it.ownerId == null ? t('Chưa có người') : '');
  const ptId = it.mine ? toiId : it.ownerId;
  const bl = it.group === 'ky_vong_dau_ra' && it.classId ? { loai: 'ky_vong', id: it.classId }
    : it.group === 'khai_bac' && it.classId ? { loai: 'khai_bac', id: it.classId }
    : thi ? { loai: 'ngay_thi', id: soCuaKhoa(it.key)! }
    : it.group === 'no_owner' && it.caseId ? { loai: 'case', id: it.caseId } : null;
  return { pt, ptId, tuyen: bgXong && it.neoLo ? <TuyenLoXong neo={it.neoLo} /> : null, han: it.due, gio: it.gio, loaiHan: lopPh ? 'phoi-hop' : LOAI_HAN_CUA_VIEC[it.group] ?? (it.group === 'khai_bac' ? 'xu-ly-vi-pham' : 'viec-van-hanh'), bl,
    khoa: nhac ? { loai: nhac[1], khoa: it.key, tieuDe: it.tieuDe ?? '', pt: pt || null, ptId, han: it.due ?? null, tt: !!(it as { tuViecCon?: boolean }).tuViecCon, moTaMay: it.moTaMay } : null };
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
  const k = useMemo<KhungCuaViec>(() => ({ loai: 'bo_sung_ho_so', id: ds[i], nhieu: ds.length > 1 }), [ds, i]);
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

function PanelMotViec({ it, tuMo = false, onDong, onDaLam, onTiep, onMo, onTaiLai, lopCham, onLopCham }: PropsViec) {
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
      return <PanelVietBcViec key={it.key} lopId={it.classId!} dot={it.key.split(':').slice(3).join(':')} nguoi={it.ownerId ?? null} tenPt={it.owner ?? null} khoa={it.key} doiNguoi={it.doiNguoi} onDong={onDong} onXong={doi} />;
    case 'ban_giao':
      /* PR-B: bàn giao khi đổi GV — `ban_giao_gv:{id}`. */
      if (it.key.startsWith('ban_giao_gv:')) return <BanGiaoGvPanel key={it.key} id={Number(it.key.split(':')[1])} onClose={onDong} onDone={doi} onTiep={onTiep} />;
      /* XM-2: dòng đã xong `ban-giao-xong:{gvcn|gvbm|gv}:{id}[:môn]` — Đổi GV mở phiếu Đổi GV; GVBM mở đúng môn của phiếu (`lenhId` máy chủ). */
      if (it.key.startsWith('ban-giao-xong:gv:')) return <BanGiaoGvPanel key={it.key} id={Number(it.key.split(':')[2])} onClose={onDong} onDone={doi} onTiep={onTiep} />;
      return <BanGiaoPanel key={it.key} classId={it.classId!} mon={it.key.startsWith('ban_giao_mon:') ? it.key.split(':')[2] ?? null : it.key.startsWith('ban-giao-xong:gvbm:') ? it.key.split(':')[3] ?? null : null}
        lenhId={it.lenhId ?? null} chiDot={it.key.startsWith('ban-giao-xong:')} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    case 'yt_xu_ly':
      /* N238 (chủ SP 17/12): việc đã xong — CÙNG khung "Xử lý · {HV}", gắn cố định lần xử lý của đợt đó (tuyến `vi_pham:{lần}`), không đọc đợt đang mở. */
      if (it.key.startsWith('yt-xong:')) return <XuLyDaXong key={it.key} studentId={it.studentId!} lan={it.lanXuLy ?? null} vpIds={it.vpIds ?? []} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
      return <XacNhanXuLyPanel key={it.key} studentId={it.studentId} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    /* N283: link cũ tới việc "Đã thực hiện" (bỏ từ N278 ②) — mở lần xử lý đó, không để khung trống. */
    case 'yt_thuc_hien':
      return <XuLyDaXong key={it.key} studentId={it.studentId!} lan={soCuaKhoa(it.key)} vpIds={[]} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    case 'yt_hoi_tinh_hinh':
      /* TINH-HINH (mockup v20 F2): TVV hỏi tình hình — GVCN ghi kết quả tại chỗ. */
      return <PanelHoiTinhHinh key={it.key} id={soCuaKhoa(it.key)!} ten={it.studentName} lop={lop} dau={dauTuViec(it)}
        onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'yt_tra_lai':
      /* TL-2 (mockup v22 T4 / T5): Vi phạm / lần xử lý bị trả lại — GV chọn Sửa rồi gửi lại · Giữ nguyên + trả lời · Xoá (cả lần: Thu hồi) tại chỗ. */
      return <PanelTraLai key={it.key} id={soCuaKhoa(it.key)!} lop={lop} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'khai_bac':
      /* GD-4d: gọi thẳng panel nhiều HV để truyền việc kế. */
      if (it.studentId === null) return <KhaiBacLoPanel key={it.key} classId={it.classId!} lop={lop} studentIds={it.emIds ?? null} onClose={onDong} onDone={doi} onTiep={onTiep} tenViec={t('Xác nhận cấp bậc vi phạm HV cũ')} />;
      return <KhaiBacPanel key={it.key} studentId={it.studentId} lop={lop} dau={dauTuViec(it)} onClose={onDong} onDone={doi} onTiep={onTiep} />;
    case 'mgmt':
      return <NganViecVanHanh key={it.key} taskId={soCuaKhoa(it.key)} onClose={onDong} onDone={doi} onTiep={onTiep} xemCon={it.xemCon} />;
    /* UI-CV-TVV (mockup `tvv.html`): KQ thi thật + Chọn bước tiếp = MỘT panel Sau thi hai bước. */
    case 'buoc_tiep': case 'thi_that':
      return <PanelSauThi key={it.key} cycleId={soCuaKhoa(it.key)!} em={{ id: it.studentId!, ten: it.studentName }} lop={lop} onDong={onDong} onDaLam={doi} onTiep={onTiep} viecThiThat={it.group === 'thi_that'} />;
    /* N374: việc của TVV sau Meeting mỗi HV một dòng; panel nhiều HV chỉ còn ở Trao đổi với PH (Chuyển lớp). */
    case 'bao_ph_yt': case 'phoi_hop_tvv':
      /* TUYEN-2 (mockup v27 T11a): dòng lớp × nguồn "n em" → panel nhiều em, khay từng em. */
      if (it.group === 'bao_ph_yt' && it.con?.length) return <PanelBaoPhNhieu key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      /* GV-2 (mockup v22 G8b): một việc → panel Trao đổi với PH (+ hai phần Meeting, khối giao việc). */
      if (it.viecId || it.group === 'bao_ph_yt') return <PanelBaoPhTvv key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      return <PanelPhoiHop key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    case 'phoi_hop_sos':
      /* N91: dòng việc chính "SOS · {HV}" (GVCN hết việc con) → panel Tuyến của lượt (việc chính + mọi việc con). */
      if (it.key.startsWith('sos_cha:') || (it.phoiHop?.kind === 'chon_buoc_sos' && it.attemptId)) return <PanelViecChinhSos key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
      return <PanelPhoiHop key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* GV-2 (B2, mockup v22 G8): Xếp lịch họp (BPXL) · Kết quả meeting (CX) — panel Meeting ba phần. */
    case 'meeting_xep_lich': case 'meeting_ket_qua':
      return <PanelMeeting key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* LPB-2a (N73, mockup v28 L3 / L4): BPXL Nhận thông tin · Chuyển lớp / Đổi GV. */
    case 'nhan_tin':
      return <PanelNhanTin key={it.key} it={it} onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
    /* N152: bước của người khác trong tuyến — người xem được tuyến xem việc chỉ đọc. */
    case 'xem_viec':
      return <PanelXemViec key={it.key} it={it} onDong={onDong} onTiep={onTiep} />;
    /* N234 PR-C (mockup v40-b): Admin theo dõi Báo cáo PH — panel đợt ⇄ chi tiết lớp (cùng panel). */
    case 'bc_ph_dot':
      /* PR-89: không `key` theo khoá dòng — sửa hạn đổi khoá (`bc-dot:…:{hạn}`), panel phải đứng yên (nơi mở đã đặt key cho việc khác). */
      return <PanelTheoDoiBc it={it} onDong={onDong} onTiep={onTiep} />;
    case 'missing_data':
      /* R3-W2 (rà 24/11): mốc PA chưa có lịch — Nhập dự kiến thi = panel Chốt ngày thi của lộ trình · Xếp lịch MTn = panel Lịch MT (hàng chưa xếp có nút Xếp lịch). */
      /* MT-QUA-THI: MT sau ngày thi — cùng panel Lịch MT (dời tuần / xoá MT tại chỗ). */
      if (/^(moc|mt-thi|thieu-mt):/.test(it.key) && it.cycleId) {
        if (it.kind === 'thi') {
          return <PanelChotNgayThi key={it.key} cycleId={it.cycleId} em={{ id: it.studentId!, ten: it.studentName }} lop={lop} duKien={null} lichNay={it.lichNay}
            onDong={onDong} onDaLam={doi} onTiep={onTiep} />;
        }
        return <StudentPlanPanel key={it.key} cycleId={it.cycleId} studentName={it.studentName} ratio={false} onClose={onDong} onDone={doi} onTiep={onTiep}
          tieuDe={tenViecDu(it).viec} />;
      }
      /* Sửa N287 (Đợt 3): người được giao không xem được HV (ngoài chi nhánh) — Lịch MT của lộ trình, không mở Sửa thông tin HV.
         Đợt 7 · Việc 1: Xếp lại MT trùng tuần / Xếp lại lịch — Lịch MT tại chỗ cho mọi người (trước: đổi trang sang hồ sơ HV); người theo dõi thấy chỉ xem (`canPlanWeek`). */
      if ((it.ngoaiHv || it.key.startsWith('mt-trung:') || it.key.startsWith('xep-lai-vang:')) && it.cycleId) return <StudentPlanPanel key={it.key} cycleId={it.cycleId} studentName={it.studentName} ratio={false} onClose={onDong} onDone={doi} onTiep={onTiep} tieuDe={tenViecDu(it).viec} />;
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
        tuanThi: data.luot.tuanStart, homNay, han: it.due ?? data.luot.quaHan ?? null, nguongDat: data.thuong?.passThreshold || null, mtCu: data.luot.lichSu,
      }) : null}
      chan={chanViec({ onDong, onTiep })}>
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
 * N91 + CV-2 (N113, mockup v30 d9): panel việc chính "SOS · {HV}" — CÙNG khối đầu panel mọi việc (Phụ trách · Hạn; đã xong thì có "Hoàn thành" / "Chỉ còn Case" để Mở lại, N479), ô Mô tả việc chính
 * bấm-là-sửa, rồi khối Tuyến (mọi việc con). Đường lưu riêng của việc chính (`/phoi-hop-sos/luot/:id/viec-chinh/*`) qua `thaoTac`; `GET /tuyen/phoi_hop/{lượt}` mang việc chính.
 */
function PanelViecChinhSos({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam?: () => void; onTiep?: (() => void) | null }) {
  const hn = useNgayNghiepVu().homNay ?? '';
  const luot = it.key.startsWith('sos_cha:') ? soCuaKhoa(it.key) : it.attemptId;   // N434: mở từ việc con "Chọn bước SOS" → cùng panel này
  const { data, error, reload } = useApi<Tuyen>(`/tuyen/phoi_hop/${luot}`, [luot]);
  const [ban, setBan] = useState<ChaSos | null>(null);
  useEffect(() => setBan(null), [data]);
  const cha = ban ?? data?.cha ?? null;
  /* N434: lượt chưa mở tuyến → khối chọn bước thay khối Tuyến; mở xong `/tuyen` tải lại, panel tại chỗ thành việc chính như thường. */
  const [vua, setVua] = useState<VuaLuu | null>(null);   // Đợt 42e: Mở tuyến rồi Đổi bước → hàng đầu và Hoàn tác của lần sau
  const chon = useChonBuoc(cha?.viecChon ?? null, setVua);
  /* Đợt 42a: ⋯ "Đổi bước", "Sửa" ở dòng chờ duyệt → khối Tuyến thành các ô tích, chân "Không đổi" · "Lưu". */
  const doi = useDoiBuoc(data ?? null, setVua);
  /* PTA 09/12 (#2801): mở từ dòng đã tải / Đang theo dõi / link việc con mà lượt không còn việc chính (N134: mọi việc con hệ thống bỏ khi điểm / mức SOS đổi)
     → nói lý do tại chỗ + làm mới Công việc để dòng cũ biến mất. */
  const hetCha = !!data && !data.cha, veTam = !!cha?.veTam;   // N541: SOS về tạm → việc vừa rút khỏi Công việc, panel vẫn đủ nội dung
  useEffect(() => { if (hetCha || veTam) invalidate('/my-work'); }, [hetCha, veTam]);
  /* XM #2660 (mockup v33 e3): người không sửa được việc chính (TVV, GV môn…) — chân "Chỉ xem · {GVCN}, Head, GĐCN hoặc QT làm" (máy chủ `chaSua` chặn; PR-38c: + GĐCN, QT theo N253 ②). */
  const chiXem = !!cha && !cha.coTheSua && !chon.data?.duocChon;
  /* Đợt 41b: tuyến đã mở, người xem giữ một Case của lượt còn chờ mình → nút sang thẳng Case đó (‹ về việc chính). Đợt 42a: cả khi phối hợp đã xong. */
  const toi = useSession().session?.user?.id, moCase = useContext(MoCaseTaiCho);
  const caseToi = cha?.cases?.find((c) => !c.tiepMt && c.nguoiGiuId === toi && c.trangThai.startsWith('cho_'));
  const tiepCase = caseToi && moCase ? <button type="button" className="btn btn-primary" onClick={() => moCase(caseToi.id)}>{t('Tiếp · {kn} ›', { kn: tenMon(caseToi.ct, caseToi.kyNang) })}</button> : undefined;
  /* N251: việc chính đã bị dừng (N134 — mức SOS đổi) → trạng thái ở chân, Tuyến của lượt vẫn đủ. */
  const chan = doi.dangMo ? { huy: { nhan: t('Không đổi'), onClick: doi.dong }, chinh: <NutLuuDoiBuoc d={doi} /> } : chanViec({ onDong, onTiep, luong: cha?.viecChon ? <NutMoTuyen c={chon} /> : tiepCase, xem: hetCha ? t('Đã dừng · SOS đã đổi') : veTam ? t('SOS về tạm, chờ đủ điểm') : chiXem ? t('Chỉ xem · {ai}, Head, GĐCN hoặc QT làm', { ai: cha?.phuTrach?.ten ?? 'GVCN' }) : null });
  /* Khung v75 màn 5 (thay L17): tiêu đề "Chọn bước SOS · Tên HV", mở tuyến rồi thì "SOS · Tên HV" (tên là link hồ sơ); dòng phụ chip "SOS n" · lớp · MTn · tuần thi.
     Mở ngoài Công việc (Đang theo dõi, Case, việc con) dòng không mang số MT / SOS / tuần → lấy từ việc chính máy chủ trả (`cha`). */
  const soMt = it.attemptNo ?? cha?.attemptNo ?? null, mucSos = it.sos ?? cha?.sos ?? null;
  /* Chủ SP 17/12: mở từ link chuông (dòng tối thiểu, chưa có tên HV) → tên + hồ sơ theo việc chính máy chủ trả (`cha.ten` = "SOS · {HV}"). */
  const tenHv = it.studentName || cha?.ten.replace(/^SOS · /, '') || '', hvId = it.studentId ?? cha?.studentId ?? null;
  const mt = soMt != null ? `MT${soMt}` : null;
  const dauSos = {
    ...dauViec({ em: null, lop: it.classCode, ngCanh: [mt, it.contextLabel?.replace(/^MT\d+(?: · )?/, '') || (cha?.tuanThi ? tuanLich(cha.tuanThi, hn) : null)].filter(Boolean).join(' · ') || null }),
    tieu: <span>{doi.dangMo ? t('Đổi bước SOS') : cha?.viecChon ? t('Chọn bước SOS') : 'SOS'} · {hvId != null ? <Link className="text-slate-100 di-trang no-underline" to={duongHoSoHocVien(hvId)}>{tenHv}</Link> : tenHv}</span>,
  };
  if (mucSos) dauSos.dong2.unshift(<ChipSos muc={mucSos} tam={veTam} dot={mt} ten={tenHv} />);
  const duong = (x: string) => `/phoi-hop-sos/luot/${cha?.attemptId}/viec-chinh/${x}`;
  /* N434: Mở lại / Hoàn tác mở lại lượt chưa chọn bước → Tuyến đọc lại (dòng chọn đổi trạng thái). */
  const sau = (c: ChaSos) => { if (c.viecChon !== cha?.viecChon) invalidate('/tuyen'); setBan(c); invalidate('/my-work'); return khoiCuaCha(c); };
  const thaoTac: ThaoTacKhoi = {
    suaHan: async (g, han, gio) => sau(await api.post<ChaSos>(duong('han'), { han, hanCu: g.hanChon, gio, gioCu: g.gio ?? null })),
    /* Đợt 42a (N479): không ai bấm Hoàn thành — chỉ Mở lại và Hoàn tác "Mở lại" (`nhanh`). K2-21: Hoàn tác → dòng "SOS · HV" về ✓; mở lại → `BaoDoiViec` (moLai) bỏ dấu dòng. */
    hoanThanh: async (_g, xong, nhanh) => { const k = sau(await api.post<ChaSos>(duong('hoan-thanh'), xong ? { nhanh: true } : { hoanTac: true, ...(nhanh && { nhanh }) })); if (xong) onDaLam?.(); return k; },
    /* N273 c19: Head đổi người phụ trách việc chính tại ô Phụ trách (null = theo luật) · Hoàn tác. */
    doiNguoi: async (_g, userId) => sau(await api.post<ChaSos>(duong('phu-trach'), { userId, phuTrachCu: cha?.phuTrachTay ? cha.phuTrach?.id ?? null : null })),
    hoanTacNguoi: async () => sau(await api.post<ChaSos>(duong('phu-trach/hoan-tac'))),
    /* PR SOS-chính: người theo dõi việc chính (`viec_theo_doi` loai 'sos'). */
    themTheoDoi: async (_g, ids) => sau(await api.post<ChaSos>(duong('theo-doi'), { userIds: ids })),
    boTheoDoi: async (_g, uid) => sau(await api.del<ChaSos>(duong(`theo-doi/${uid}`))),
    chuTep: 'gv_sos',
    suaChu: async (_g, khoi, noiDung, noiDungCu) => {
      if (khoi === 'mo_ta') return sau(await api.post<ChaSos>(duong('mo-ta'), { moTa: noiDung || null, moTaCu: cha?.moTaTuDong ? null : noiDungCu || null }));
      const r = await api.put<{ ketQua: ChaSos['ketQua'] }>(`/giao-viec/sos/${cha!.attemptId}/chu`, { khoi, noiDung, noiDungCu });
      const c = { ...cha!, ketQua: r.ketQua }; setBan(c); return khoiCuaCha(c);
    },
  };
  const truoc = data?.cha?.truoc && <SosTruoc truoc={data.cha.truoc} />;   // Đợt 42a: dòng gập ngay dưới Mô tả
  const daiChoBo = data && !doi.dangMo && (coChoBo(data) || data.doiBuoc?.some((b) => b.trangThai === 'cho')) ? <DaiChoBoLuot tuyen={data} onSua={doi.co ? doi.mo : undefined} /> : undefined;
  return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={dich(it.tieuDe)} dau={dauSos} onDong={onDong} chan={chan}>
      <MucDoiBuoc d={doi} />
      <div className="pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !data ? <Skeleton rows={5} />
          : cha ? <ThanViec gv={{ g: { ...khoiCuaCha(cha), conMo: soBuocConMo(data) }, dat: () => {}, reload }} hangMoi={vua} thaoTac={thaoTac} chaLoai="sos" tuyen={data} sauDau={cha.viecChon ? undefined : <>{daiChoBo}{!doi.dangMo && <ThanhCanLam tuyen={data} />}</>} sauMoTa={truoc} chon={cha.viecChon ? <>{truoc}<KhoiChonBuoc c={chon} tuyen={data} /></> : doi.dangMo ? <>{truoc}<KhoiDoiBuoc d={doi} tuyen={data} /></> : undefined} tenHv={tenHv || undefined} />
            : <KhuonThan tuyen={<TuyenViec g={null} tuyen={data} anCha />} />}
      </div>
    </KhungPanel>
  );
}
/** Việc chính SOS → dáng khối việc chung (chỉ các trường khối đầu panel đọc). */
const khoiCuaCha = (c: ChaSos): KhoiGv => ({
  loai: 'phoi_hop', id: c.attemptId, tieuDe: c.ten, studentId: c.studentId, mo: c.trangThai === 'mo', branchId: c.branchId ?? null,
  phuTrach: c.phuTrach ? [c.phuTrach] : [], macDinh: c.phuTrachLuat ? [c.phuTrachLuat] : [], duocGiao: !!c.phuTrachTay, giaoBoi: null, giaoLuc: null,
  han: c.han, gio: c.gio ?? null, hanMacDinh: c.hanMacDinh, hanChon: c.hanChon, coTheSuaHan: c.coTheSua && !c.viecChon,
  theoDoi: (c.theoDoi ?? []).map((x) => ({ nguon: 'tay', vai: null, ...x })), toiTheoDoi: false, coTheDoiNguoi: !!c.coTheDoiPhuTrach, coTheSuaTheoDoi: c.coTheSua,
  hoanTacDuoc: !!c.coTheDoiPhuTrach, moTa: c.moTa && !c.moTaTuDong ? { noiDung: c.moTa, suaBoi: null, suaLuc: '' } : null, moTaTuDong: c.moTaTuDong ? c.moTa : null,
  coTheSuaMoTa: c.coTheSua, coTheSuaKetQua: c.coTheSua, viecCon: c.viecCon ?? [], quanViecCon: !!c.quanViecCon && !c.viecChon,
  lichSu: c.lichSu.map((l) => ({ ...l, truong: l.truong === 'hoan_thanh' ? 'xong' : l.truong, cuTen: l.cuTen ?? l.ten ?? null, moiTen: l.moiTen ?? l.ten ?? null })),
  /* Đợt 42a (N479): tuyến tự đóng khi hết bước và hết Case → đang mở thì không có nút, trừ khi mở lại mà không còn bước nào (đóng lại được); đã xong thì Mở lại được (N273 c2: tự xong cũng vậy). */
  hoanThanh: c.viecChon || c.veTam ? null : c.trangThai !== 'mo' ? { xong: true, coThe: c.coTheSua, chiCase: chiConCase(c) } : c.conMo ? null : { xong: false, coThe: c.coTheSua }, conMo: c.conMo,
  ketQua: c.ketQua ?? null,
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
                  anh ds={nguoi.map((g) => ({ id: g.id, ten: g.name, phu: phuGv(g) }))} value={chonNguoi(chon, nguoi, (g) => phuGv(g))}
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
                ? <DoiNguoiPhuTrach caseId={data.id} ownerCu={data.ownerUserId ?? null} ungVien={data.doiChu.ungVien} branchId={data.doiChu.branchId} onXong={() => { onDaLam(); onDong(); }} onTaiLai={reload} />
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
  const tenDong = tvv ? t('Trao đổi với PH · Kết quả meeting') : dich((it.tieuDe ?? '').split(' · ')[0] || t('Phối hợp SOS'));   // rà 03/12: dòng dựng từ bước Tuyến cũ có thể thiếu tiêu đề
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
  /* Đợt 81b: khung một việc con ghi đúng tên bước ở Tuyến ("GVCN trao đổi ngắn với HV"); tuyến chưa tải thì suy từ tên dòng, cùng luật tên bước. */
  const buocNay = mot ? tuyenCon.data?.buoc.find((b) => b.viec?.loai === 'phoi_hop' && b.viec.id === mot)?.ten ?? tenBuocSos(it) : null;
  const ten = buocNay ? dich(tenBuocHien(bacDu(buocNay))) : tenDong;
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
  const idHv = it.studentId ?? it.hvXem;   // Đợt 71g: việc đã xong mang HV ở trường riêng
  const dau = mot ? { ...dauViec({ em: idHv ? { id: idHv, ten: it.studentName } : undefined, lop: it.classCode, ngCanh: chipNguon(gv.g) }),
    ghim: mucMot.length ? <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={mucMot} /> : undefined } : dauViec({
    /* PR-38c: hạn ở khối Phụ trách · Hạn chỉ xem (`xemCua`) — không lặp chip ở dòng phụ. */
    ngCanh: <><Link className="ten-ho-so" to={`/hoc-vien/lop/${it.classId}?tab=y-thuc&sub=phoi-hop`}>{it.classCode}</Link>{` · ${tvv ? t('{n} HV cần báo', { n }) : t('{n} HV cần làm', { n })}`}</>,
  });
  /* N434: việc chọn bước mở từ hồ sơ / link chuông (dòng không mang lượt) → cùng panel việc chính như ở Công việc. */
  if (gv.g?.chonBuoc) return <PanelViecChinhSos it={{ ...it, attemptId: gv.g.chonBuoc }} onDong={onDong} onDaLam={onDaLam} onTiep={onTiep} />;
  if (mot) return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={ten} dau={dau} onDong={onDong} quyChe={data?.rows.some((r) => r.canAct && !r.summary.complete) ? qc : null}
      chan={chanViec({ onDong, onTiep, xem: viec1?.a.status === 'removed' ? (gv.g?.choBo ? t('Chờ Head duyệt bỏ') : t('Đã bỏ')) : gv.g && !gv.g.hoanThanh?.coThe ? chiXemAi(gv.g) : null })}>
      <div className="pt-4">
        {gv.g ? <ThanViec gv={gv} tuyen={tuyenCon.data} onDaDoi={onDaLam} tenHv={it.studentName || undefined}
          rieng={<>
            {bo && viec1 && <FormBo id={viec1.a.id} tvv={null} deNghi={viec1.a.boThang === false} onDong={() => setBo(false)} onXong={() => { setBo(false); daDoi1(); }} />}
            {viec1?.a.deNghiBo && viec1.a.status === 'pending' && <TheDeNghiBo a={viec1.a} onXong={daDoi1} />}
          </>} />
          : gv.error ? <ErrorState message={gv.error.message} hint={gv.error.hint} status={gv.error.status} onRetry={gv.reload} /> : <Skeleton rows={4} />}
      </div>
    </KhungPanel>
  );
  return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={ten} dau={dau} onDong={onDong} quyChe={data?.rows.some((r) => r.canAct && !r.summary.complete) ? qc : null}
      chan={chanViec({ onDong, onTiep })}>
      <div className="pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
          : !data ? <Skeleton rows={4} />
          /* TUYEN-2 (mockup v27 T5): cột Tuyến (chuỗi chấm + Đang ở) + khay em — chuỗi đi cùng GET Phối hợp lớp (0 request thêm). */
          : <BangPhoiHop turns={data.rows} chuoi={data.chuoiTuyen ?? null} che={tvv ? { loai: 'tvv' } : { loai: 'gvcn', khoa: it.phoiHop?.khoa ?? '' }} chiEm={it.studentId} lop={it.classCode ?? undefined}
              onChanged={() => { reload(); onDaLam(); }} />}
      </div>
    </KhungPanel>
  );
}
