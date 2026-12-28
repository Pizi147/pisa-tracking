import { useEffect, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { gopKhiVoHieu, taiTruocGop, useApi } from '../../lib/useApi.ts';
import { invalidate } from '../../lib/api.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { usePeriods } from '../../ui/Filters.tsx';
import { ClassYThucCard } from '../yThuc/ClassYThucCard.tsx';
import { KetThucLopPanel, MoLaiLopPanel, XoaLopPanel } from './XoaKetThucLopPanel.tsx';
import { DauTrangLop, type HoSoLop, type ViecDauTrang } from './DauTrangLop.tsx';
import type { MoBanGiao } from './DaiChuyenLop.tsx';
import { ThongTinLopPanel } from './ThongTinLopPanel.tsx';
import { NganXuatTest } from '../test/NganXuatTest.tsx';
import { TabHocVienLop } from './TabHocVienLop.tsx';
import { DiemTheoLop } from '../cham/DiemTheoLop.tsx';
import { ngheMoLuoiDiem } from '../cham/moLuoiDiemLop.ts';
import { duongDiemTheoLuot, type DanhSachLuot } from '../cham/LuoiChamLop.tsx';
import { Nhan } from '../../ui/Nhan.tsx';
import { PhanTichLopTab } from './PhanTichLopTab.tsx';
import { TabBaoCaoPh } from './TabBaoCaoPh.tsx';
import { DOT_XUAT_FT, DOT_XUAT_THUONG, TAB_HO_SO_LOP_NHAN, badgeTab, dongTab, duongLichTest, laViecChamCheo, laViecTinhHinhLop, laViecYThucLop, ngay, nhanLuotTuan, tabHienCuaLop, tabMacDinhLop, tuanChamLop, vaiXemHocVien, xemYThucTheoVai, type TabHoSoLop } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';
import { TabTongKetLop } from './TabTongKetLop.tsx';
import { CotViecLop } from './CotViecLop.tsx';
import { duongViecLop, laGvThuan, useViecLop } from './ThanhViecLop.tsx';
import { moCaDong } from '../congViec/lamTaiCho.ts';
import { BocThan } from '../congViec/KhungViecChung.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { LichSuThayDoi } from '../../ui/LichSuThayDoi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const BanGiaoPanel = lazyHop(() => import('./BanGiaoPanel.tsx').then((x) => x.BanGiaoPanel));
const SuaCaLopPanel = lazyHop(() => import('../students/SuaCaLopPanel.tsx').then((x) => x.SuaCaLopPanel));
const IntakePanel = lazyHop(() => import('../students/IntakePanel.tsx').then((x) => x.IntakePanel));
const BanGiaoGvPanel = lazyHop(() => import('./BanGiaoGvPanel.tsx').then((x) => x.BanGiaoGvPanel));

/**
 * HỒ SƠ LỚP (đặc tả §3.7; mockup 06 menu dòng A, 06c §1, 10b; OV M2 §1–3) — đầu trang nút cố định + ⋯, ba tab
 * Học viên · Ý thức & Phối hợp · Phân tích lớp (bỏ tab Giáo viên: phân công ở ⋯ › Thông tin lớp), bảng điểm cả lớp cuối trang mở sẵn.
 * Tab và chế độ xem nằm trên URL (`?tab=`, `?che-do=`). Một panel một lúc (G-8): `viec` giữ đúng MỘT việc đang mở.
 */
export default function ClassOverviewPage() {
  const { classId } = useParams();
  const { homNay } = useNgayNghiepVu();
  const [params, setParams] = useSearchParams();
  const cheDoUrl = params.get('che-do');
  const cheDo = (['ket-qua', 'tien-do', 'mock-test', 'thong-tin'] as const).find((k) => k === cheDoUrl) ?? 'diem';
  const { session } = useSession();
  const periods = usePeriods();
  const [periodId, setPeriodId] = useState<number | null>(null);
  const [viec, setViec] = useState<ViecDauTrang | null>(null);
  /** AUDIT-1611 B3-11: ô phân công mở sẵn khi bấm "Đổi" ở dải GV đầu trang. */
  const [oPc, setOPc] = useState<string | null>(null);
  /** P9a: panel Xét lại lộ trình — `studentId` null = cả lớp (việc), số = một em (chip trên dòng). */
  const [moChon, setMoChon] = useState(false);
  /** Đợt 61: lớp đã mở Kết quả đầu ra (lớp thường) — tab ở lại tới khi rời trang lớp. */
  const kqMo = useRef<number | null>(null);
  /** PR-DL → PR-OV3a: khối "Điểm Test của lớp" cuối trang — mở sẵn, vẫn thu gọn được. UI-HO-SO-LOP: GIỮ vị trí V4 ([XM] truy vết V5 ghi "gập, chỉ tab Học viên"). */
  /* UI-HO-SO-LOP (chủ SP 23/10, [XM] T6): khối điểm GẬP sẵn, nhớ lần mở / gập (máy này). */
  const [moDiem, setMoDiem] = useState(() => { try { return localStorage.getItem('pisa.khoiDiemLop') === '1'; } catch { return false; } });
  useEffect(() => { try { localStorage.setItem('pisa.khoiDiemLop', moDiem ? '1' : '0'); } catch { /* chế độ riêng tư */ } }, [moDiem]);
  /** PR-CT: panel Bàn giao mở kèm môn (GVBM) và/hoặc đúng một lệnh (từ hồ sơ HV). */
  const [bg, setBg] = useState<{ mon: string | null; lenhId: number | null; lop: number | null; sap?: boolean; viet?: boolean }>({ mon: null, lenhId: null, lop: null });
  /* PR-B: panel bàn giao khi đổi GV đang mở (id việc). */
  const [bgGv, setBgGv] = useState<number | null>(null);
  /* RA-LOI-0611 (PTA 06/11): đợt mà tab Báo cáo PH vừa thấy đủ mọi em mọi phần — chip "quá hạn" của đợt đó tắt tại chỗ, không tải lại /overview. */
  const [bcDu, setBcDu] = useState<string | null>(null);
  /*
   * PR-TD2-c: tab Học viên (mặc định của lớp đang chạy) cần roster + danh sách lượt điểm — bắt đầu tải CÙNG LÚC với `/overview`
   * thay vì chờ nó xong mới gắn bảng (bớt một tầng chờ). Khối con dùng lại bản tải trước (`useApi`: dangBay / bản vừa xem).
   * TD-QUET (đề xuất 2): ba đường đi MỘT lời gọi `/classes/:id/ho-so` (máy chủ đọc lượt / điểm / lịch của lớp một lần) — khối con vẫn đọc đúng URL lẻ.
   */
  const tabUrl = params.get('tab'), xemCk = params.get('xem') === 'cuoi-khoa';
  useEffect(() => {
    if (!classId) return;
    const id = Number(classId);
    taiTruocGop(`/classes/${classId}/ho-so`, {
      overview: `/classes/${classId}/overview`,
      ...(tabUrl && tabUrl !== 'hoc-vien' ? {} : { roster: `/classes/${classId}/roster`, diemTheoLuot: duongDiemTheoLuot(id), hvCu: `/classes/${classId}/hv-cu` }),   // hvCu (N359 ③) đọc chung với roster
    }, true);   // Đợt 42b: chưa biết loại lớp — máy chủ bỏ lưới điểm (`diemTheoLuot`) ở lớp Fast Track
    /* R3-T3 (rà 24/11): bó phần 2 gửi CÙNG LÚC (trước chờ `/overview` về ~1–2,5 s) — điều kiện chỉ biết sau `overview` (quyền, lớp đã kết thúc, lớp thường)
       để máy chủ tự bỏ (`tuy=1`, phần 204). Bó sau `/overview` bên dưới giữ làm lưới: đường đã đang bay / đã có thì không gọi lại. */
    taiTruocGop(`/classes/${classId}/ho-so`, {
      ...(laGvThuan(session?.roles) ? {} : { viecCuaToi: duongViecLop(id) }),
      xoaKetThuc: `/classes/${classId}/xoa-ket-thuc`,
      ...((!tabUrl || tabUrl === 'hoc-vien') && cheDo === 'diem' && !xemCk ? { cases: `/cases?classId=${classId}&kemTam=1` } : {}),
    }, true);
  }, [classId]); // eslint-disable-line react-hooks/exhaustive-deps
  /* R3-T4 (rà 24/11): lưu xong (`invalidate('/classes')`…) → các phần đang hiện tải lại bằng hai GET `ho-so` song song, cùng hai bó lúc mở trang (trước ~6 GET lẻ). */
  useEffect(() => {
    if (!classId) return undefined;
    const id = Number(classId);
    return gopKhiVoHieu(`/classes/${id}/ho-so`, [
      { overview: `/classes/${id}/overview`, roster: `/classes/${id}/roster`, diemTheoLuot: duongDiemTheoLuot(id), hvCu: `/classes/${id}/hv-cu` },
      { viecCuaToi: duongViecLop(id), xoaKetThuc: `/classes/${id}/xoa-ket-thuc`, cases: `/cases?classId=${id}&kemTam=1` },
    ]);
  }, [classId]);
  const { data, loading, error, reload } = useApi<HoSoLop>(classId ? `/classes/${classId}/overview` : null);
  /* GD-6 (lời 35, V22): badge tab = SỐ, đỏ khi có việc quá hạn của tôi — đọc từ `viec-theo-em` mà cột Công việc đã tải (cùng URL, không thêm lời gọi). */
  const viecLop = useViecLop(data?.id ?? null, !!data && data.status !== 'finished');
  /* TAI-NHANH-0711c: lớp đã gọi sớm `/cases?classId` (một lần mỗi lớp — dựng lại không gọi thêm). */
  const daGoiSom = useRef<number | null>(null);

  useEffect(() => {
    if (periodId === null && periods.data?.length && homNay) {
      const cur = periods.data.find((p) => p.weekStart <= homNay && p.weekEnd >= homNay);
      setPeriodId(cur?.id ?? periods.data[0].id);
    }
  }, [periods.data, periodId, homNay]);

  /*
   * LỐI VÀO TỪ VIỆC ĐỎ / BADGE "Hết khoá" (PR-LT): `?viec=chuyen-tiep` mở panel Chuyển tiếp
   * lớp MỘT LẦN rồi xoá tham số khỏi URL — không mở lại nếu người dùng tự đóng rồi tải lại.
   * `?viec=phan-cong` (PR-LOP, K1-05): việc "lớp thiếu GV môn" mở Thông tin lớp, phần Phân công đang sửa (PR-OV3a).
   */
  useEffect(() => {
    const v = params.get('viec');
    /* P9b: lớp thường — link cũ `?viec=lo-trinh-ca-lop | chuyen-tiep | ky-vong`, `?che-do=lo-trinh`, `?tab=dau-ra` → Kết quả đầu ra (`?xem=cuoi-khoa`,
       giữ `&em=`). R5.3: lớp FT không còn panel "Chuyển tiếp lớp" — `?viec=chuyen-tiep` (badge Xếp lớp, Hết khoá, yêu cầu duyệt) mở tab Học viên, bật sẵn chọn nhiều (› Chuyển lớp…). */
    const thuongV = data?.programme?.scoringMode === 'ratio';
    if (data && thuongV && (v === 'chuyen-tiep' || v === 'lo-trinh-ca-lop' || v === 'ky-vong' || params.get('che-do') === 'lo-trinh' || (params.get('che-do') === 'ket-qua' && !data.lienTuc) || params.get('tab') === 'dau-ra')) {
      doiThamSo({ viec: null, tab: null, 'che-do': null, xem: 'cuoi-khoa' });
    } else if (data && v === 'chuyen-tiep') {
      doiThamSo({ viec: null, tab: null, 'che-do': null });
      setMoChon(true);
    } else if (data && v === 'phan-cong' && (data.viewer.canAssign || data.viewer.canAssignSubject)) {
      setViec(v);
      doiThamSo({ viec: null });
    } else if (data && v === 'ban-giao') {
      /* PR-CT: việc Bàn giao (Công việc) và nút ở hồ sơ HV — `?viec=ban-giao[&mon=][&lenh=]`. Máy chủ chặn người không có quyền đọc phiếu. */
      setBg({ mon: params.get('mon'), lenhId: Number(params.get('lenh')) || null, lop: null });
      setViec('ban-giao');
      doiThamSo({ viec: null, mon: null, lenh: null });
    } else if (data && v === 'ban-giao-gv' && Number(params.get('id'))) {
      /* PR-B: việc / thông báo bàn giao khi đổi GV — `?viec=ban-giao-gv&id=`. Máy chủ chặn người không có quyền đọc. */
      setBgGv(Number(params.get('id')));
      doiThamSo({ viec: null, id: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  /*
   * "NHẬP ĐIỂM" = CUỘN TỚI LƯỚI (chủ SP 26/11, bỏ panel Nhập điểm lớp ở hồ sơ lớp): nút đầu trang, việc Nhập điểm, ⋯ dòng em (`moLuoiDiemLop`)
   * và link `?nhap-diem=<lượt|1>[&trong=1|cu]` đều vào đây — mở khối điểm, sang đúng lượt (không có → lượt mở sẵn), con trỏ vào ô trống đầu.
   * Tab Ý thức / Báo cáo PH không có khối điểm → về tab mặc định.
   * Đợt 42b (PTA 26/12): lớp FAST TRACK không còn khối này — mọi lối trên mở trang Test đúng lớp, đúng tuần của lượt đó (`tuanChamLop`, chờ `/roster`);
   * vai không nhập điểm (TVV, CX) và lớp đã kết thúc: bảng Mock Test.
   */
  const di = useNavigate();
  const [diTest, setDiTest] = useState<{ luot: string | null; thay: boolean } | null>(null);
  const hvTest = useApi<Parameters<typeof tuanChamLop>[0]>(diTest && classId ? `/classes/${classId}/roster` : null);
  useEffect(() => {
    if (!diTest || !(hvTest.data || hvTest.error)) return;
    di(duongLichTest({ classId: Number(classId), periodId: tuanChamLop(hvTest.data ?? [], diTest.luot) }), { replace: diTest.thay });
    setDiTest(null);
  }, [diTest, hvTest.data, hvTest.error]); // eslint-disable-line react-hooks/exhaustive-deps
  const [yeuCauDiem, setYeuCauDiem] = useState<{ seq: number; luot: string | null; loc?: 'trong' | 'cu' } | null>(null);
  const moLuoi = useRef<(luot: string | null, loc?: 'trong' | 'cu') => boolean>(() => false);
  moLuoi.current = (luot, loc) => {
    if (!data?.viewer.coTheXemDiem || chuaCoBai(data)) return false;
    if (data.programme?.scoringMode !== 'ratio') {
      const thay = params.has('nhap-diem');
      if (data.viewer.canEnterScores && data.status !== 'finished') setDiTest({ luot, thay });
      else doiThamSo({ 'nhap-diem': null, trong: null, tab: data.status === 'finished' ? 'hoc-vien' : null, 'che-do': 'mock-test' });
      return true;
    }
    const t0 = params.get('tab');
    if (t0 === 'y-thuc' || t0 === 'tinh-hinh' || t0 === 'bao-cao-ph' || xemCk) doiThamSo({ tab: null, sub: null, 'che-do': null, dot: null, xem: null, em: null });
    setMoDiem(true);
    setYeuCauDiem((x) => ({ seq: (x?.seq ?? 0) + 1, luot, loc }));
    return true;
  };
  useEffect(() => ngheMoLuoiDiem(Number(classId), (d) => moLuoi.current(d.luot, d.loc)), [classId]);
  useEffect(() => {
    if (!yeuCauDiem) return undefined;
    const id = requestAnimationFrame(() => document.getElementById('khoi-diem-lop-nut')?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(id);
  }, [yeuCauDiem?.seq]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const nd = params.get('nhap-diem');
    if (!data || !nd) return;
    const tr = params.get('trong');
    if (moLuoi.current(nd === '1' ? null : nd, tr === 'cu' ? 'cu' : tr ? 'trong' : undefined) && data.programme?.scoringMode === 'ratio') doiThamSo({ 'nhap-diem': null, trong: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, params.get('nhap-diem')]);

  const doiThamSo = (patch: Record<string, string | null>, moi = false) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) { if (v === null) next.delete(k); else next.set(k, v); }
    setParams(next, { replace: !moi });
  };

  if (error) return <ErrorState trang message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !data) return <Skeleton rows={8} />;

  /* PR-TK: lớp đã kết thúc có thêm tab "Tổng kết" — đứng đầu và là tab mở mặc định (tab khác phải ghi rõ trên URL). */
  const daKetThuc = data.status === 'finished';
  const thuong = data.programme?.scoringMode === 'ratio';
  const bc = data.baoCaoPh ?? null;
  const coYThuc = xemYThucTheoVai(session?.roles);   // N63 ⑤: BPXL không có tab Ý thức (máy chủ 403)
  const coPhanTich = !data.khongCoTest;   // Đợt 50a: không có khái niệm Đạt
  /* Đợt 42b: Cuối khoá của lớp thường nằm trong tab Học viên, cách xem Kết quả đầu ra; địa chỉ giữ `?xem=cuoi-khoa` (link cũ, và luật hỏi khi rời lúc đang sửa dở — `conTrongCuoiKhoa`). */
  const cuoiKhoa = xemCk && thuong && !data.lienTuc;
  if (cuoiKhoa) kqMo.current = data.id;
  const tab: TabHoSoLop = cuoiKhoa ? 'hoc-vien' : tabMacDinhLop(params.get('tab'), daKetThuc, !!bc, coYThuc, coPhanTich, params.get('sub'));
  /*
   * TAI-NHANH-0711c: các đường chỉ biết điều kiện sau `/overview` — việc của lớp (`CotViecLop`), Xoá / Kết thúc lớp
   * (`DauTrangLop`), Case cả lớp (bảng FT `BangHoSoLop`, tab Học viên · cách xem Tổng hợp) — trước chỉ gọi khi effect của lần dựng đầu chạy, sau khi
   * cả trang lớn dựng xong (~30–100 ms sau `/overview`). Gọi NGAY lúc `/overview` về, CÙNG URL, CÙNG điều kiện gắn → hook dùng lại lời gọi đang bay
   * (`dangBay`), không thêm lần đọc nào. Điều kiện hẹp hơn thực tế (vd `?che-do=ket-qua` bị đổi về Tổng hợp) chỉ là không gọi sớm.
   */
  if (daGoiSom.current !== data.id && String(data.id) === classId) {
    daGoiSom.current = data.id;
    /* TD-QUET (đề xuất 2): các đường này đi MỘT lời gọi `/classes/:id/ho-so` (cùng điều kiện, cùng URL lẻ cho khối con). */
    taiTruocGop(`/classes/${data.id}/ho-so`, {
      ...(data.viewer.isCoreTeacher || !laGvThuan(session?.roles) ? { viecCuaToi: duongViecLop(data.id) } : {}),   // N71: cả lớp đã kết thúc   // AUDIT-1611 gói 13: GV thuần dựng từ /my-work đã nạp
      ...(data.viewer.coTheXoaKetThuc || data.viewer.coTheKetThucLop ? { xoaKetThuc: `/classes/${data.id}/xoa-ket-thuc` } : {}),
      ...(!thuong && tab === 'hoc-vien' && cheDo === 'diem' ? { cases: `/cases?classId=${data.id}&kemTam=1` } : {}),
    });
  }
  const tabMacDinh = tabMacDinhLop(null, daKetThuc, !!bc, coYThuc, coPhanTich);
  const dsTab = tabHienCuaLop(daKetThuc, !!bc, coYThuc, coPhanTich);
  /* BAO-CAO-PH (mockup t0, e1): chip nhẹ trên tab — đợt đang mở "Tháng 11 · hạn 30/11", vừa quá hạn mà lớp chưa đủ "… · quá hạn 2 ngày" (đỏ, V22 không biểu tượng). Không chuông, không việc. */
  /* GD-6 (cấm chữ dài trong tiêu đề — lời 35): đợt + hạn Báo cáo PH ở đầu nội dung tab (TabBaoCaoPh), tab chỉ "Báo cáo PH" + số việc của tôi. */
  const laViec = (viecLop.data?.cuaToi ?? []).flatMap((x) => (x.con?.length ? x.con : [x])).filter((x) => x.classId === data.id);
  /* AUDIT-2111 B2-03: badge tab = `badgeTab` như Công việc (số = cần làm ngay; rê chuột "m quá hạn trong n việc"); không việc gấp → viên mờ n việc. */
  const soTab = (ds: readonly WorkItem[]) => { if (!ds.length) return {}; const b = badgeTab(ds, homNay ?? ''); return b.so ? { badge: b } : { so: b.n }; };
  const vBc = bcDu && bcDu === bc?.dot ? [] : laViec.filter((x) => x.group === 'bao_cao_ph');
  /* Ý thức: CÙNG dòng với khối trong tab (`ClassYThucCard`) — Vi phạm, Trao đổi với PH và cả Phối hợp SOS, Tình hình học tập (`laViecYThucLop`; hai mục này ở Công việc thuộc Học thuật). */
  const dongYThuc = dongTab((viecLop.data?.dongToi ?? []).filter((x) => !laViecChamCheo(x) && laViecYThucLop(x)), moCaDong)
    .filter((x) => x.classId === data.id || !!x.con?.some((c) => c.classId === data.id));
  /* N126 ⑤ (#40, PTA 02/12): số tab = SỐ VIỆC của khối đó (đơn vị đếm như badge), không phải số "cần làm ngay". Màu vẫn theo `badgeTab` (đỏ quá hạn · vàng hôm nay · mờ khi không gấp). */
  /* Đợt 42b: chia theo tab (`laViecTinhHinhLop`); tab Vi phạm chỉ đếm Cần xử lý (PTA, khung v75) — Trao đổi với PH, chờ duyệt… ở cột Công việc. */
  const viecDau = (x: WorkItem) => x.con?.[0] ?? x;
  const soTabYt = (ds: readonly WorkItem[]) => { if (!ds.length) return {}; const b = badgeTab(ds, homNay ?? ''); return b.so ? { badge: { ...b, so: b.n } } : { so: b.n }; };
  const badgeTabLop = (k: TabHoSoLop) => (k === 'y-thuc' ? soTabYt(dongYThuc.filter((x) => viecDau(x).group === 'yt_xu_ly')) : k === 'tinh-hinh' ? soTabYt(dongYThuc.filter((x) => laViecTinhHinhLop(viecDau(x)))) : k === 'bao-cao-ph' ? soTab(vBc) : {});
  const dong = () => { setViec(null); setOPc(null); };
  const bgLenh = Number(params.get('ban-giao')) || 0;
  /* Lớp thường — ⋯ Cuối khoá… / dải nhắc / việc mở cách xem Kết quả đầu ra. FT không còn Chuyển tiếp lớp (R5.3). */
  const moViec = (v: ViecDauTrang) => {
    if (v === 'lo-trinh-ca-lop' || v === 'chuyen-tiep') { if (thuong) doiThamSo({ tab: null, 'che-do': null, loc: null, xem: 'cuoi-khoa' }, true); }   // push: Back về đúng chỗ vừa đứng
    else setViec(v);
  };
  const moBanGiao = (o: MoBanGiao) => { setBg({ mon: o.mon ?? null, lenhId: o.lenhId ?? null, lop: o.lop ?? null, sap: o.sap, viet: o.viet }); setViec('ban-giao'); };
  const nhanTab = (k: TabHoSoLop) => (k === 'bao-cao-ph' && data.baoCaoPh ? dich(data.baoCaoPh.tab) : TAB_HO_SO_LOP_NHAN[k]);   // N234 A2: tên tab theo loại lớp
  const xong = () => { invalidate('/classes'); invalidate('/hoc-vien-lop'); reload(); };
  return (
    <div className="page space-y-4 max-sm:space-y-3 max-sm:pb-[100px]">
      <DauTrangLop data={data} oCuoiKhoa={cuoiKhoa} onViec={moViec} onDoiGv={(k) => { setOPc(k); moViec('phan-cong'); }}
        onBanGiao={moBanGiao} onBanGiaoGv={setBgGv} />

      <HangTab panelId="ho-so-lop-vung" ariaLabel={t('Hồ sơ lớp')} value={tab}
        onChange={(k: TabHoSoLop) => doiThamSo({ tab: k === tabMacDinh ? null : k, sub: null, hv: null, 'che-do': null, dot: null, xem: null, em: null })}
        tabs={dsTab.map((k) => ({ key: k, label: nhanTab(k), ...badgeTabLop(k) }))} />

      {/* Đợt 41c: cột Công việc đứng trái ở mọi tab. N71: lớp đã kết thúc vẫn hiện việc còn của người xem. */}
      <div className="lcv-hai">
      <CotViecLop key={data.id} classId={data.id} gvcn={data.viewer.isCoreTeacher} onDoi={xong} />
      <div className="lcv-vung space-y-4 max-sm:space-y-3">
      <div id="ho-so-lop-vung" role="tabpanel" aria-label={nhanTab(tab)} className="space-y-4 max-sm:space-y-3 empty:hidden">
      {tab === 'tong-ket' && <TabTongKetLop classId={data.id} />}
      {tab === 'hoc-vien' && (
        <TabHocVienLop lop={data} cheDo={cuoiKhoa ? 'ket-qua' : cheDo} daMoKq={kqMo.current === data.id} emMo={Number(params.get('em')) || null} onDaMoEm={() => doiThamSo({ em: null })} moChon={moChon}
          onCheDo={(m) => (m === 'ket-qua' && thuong ? doiThamSo({ 'che-do': null, em: null, tuan: null, loc: null, xem: 'cuoi-khoa' })
            : doiThamSo({ 'che-do': m === 'diem' ? null : m, em: null, tuan: null, ...(cuoiKhoa ? { tab: daKetThuc ? 'hoc-vien' : null, xem: null, loc: null } : {}) }))}
          tuan={params.get('tuan')} onTuan={(w) => doiThamSo({ tuan: w })}
          onDoi={xong} onThemHocVien={() => setViec('hoc-vien')} onBanGiao={moBanGiao} onDocBanGiao={(id) => doiThamSo({ 'ban-giao': String(id) })} />
      )}
      {(tab === 'y-thuc' || tab === 'tinh-hinh') && <ClassYThucCard key={tab} classId={data.id} phan={tab === 'y-thuc' ? 'vi-pham' : 'tinh-hinh'} thuong={thuong} />}
      {tab === 'phan-tich' && <PhanTichLopTab classId={data.id} daKetThuc={daKetThuc} />}
      {tab === 'bao-cao-ph' && <TabBaoCaoPh key={data.id} lopId={data.id} ct={data.programme?.code ?? data.kind} dot={params.get('dot')} onDot={(ma) => doiThamSo({ dot: ma })} viet={params.get('viet') === '1'} onViet={() => doiThamSo({ viet: null })}
        onDuHet={(ma, du) => setBcDu((x) => (du ? ma : x === ma ? null : x))} onDoiDot={() => { invalidate('/classes'); reload(); }} />}
      </div>

      {tab !== 'y-thuc' && tab !== 'tinh-hinh' && tab !== 'bao-cao-ph' && !cuoiKhoa && thuong && data.viewer.coTheXemDiem && !chuaCoBai(data) && <KhoiDiemLop key={data.id} classId={data.id} mo={moDiem} onDoi={() => setMoDiem((m) => !m)} yeuCau={yeuCauDiem} />}
      </div>
      </div>

      {viec === 'lich-su' && <LichSuThayDoi loai="lop" id={data.id} dong2={[data.code]} onClose={dong} />}
      {viec === 'lich-su-gop-y' && <LichSuThayDoi loai="gop-y" id={data.id} dong2={[t('Góp ý hàng tuần'), data.code]} onClose={dong} />}
      {/* N189 (chủ SP 10/12): dải / `?viec=ban-giao` mở việc Bàn giao CÙNG khung Công việc (Phụ trách · Hạn · Theo dõi · Tuyến · ⋯ Xoá việc) — khung id như
          máy chủ (`mywork` 2e): lớp nguồn · lớp × môn (gộp: môn đầu) · phiếu đổi GV. "Sắp nhận" (phiếu lớp khác, chỉ đọc) và đọc theo lệnh: không phải việc → không khung. */}
      {viec === 'ban-giao' && (
        <BocThan k={bg.lop && bg.lop !== data.id && !bg.viet ? null : bg.mon ? { loai: 'ban_giao_mon', id: null, lopId: bg.lop ?? data.id, mon: bg.mon.split(',')[0] } : { loai: 'ban_giao', id: bg.lop ?? data.id }}
          onXoa={() => { dong(); xong(); }}>
          <BanGiaoPanel classId={bg.lop ?? data.id} dich={bg.lop && !bg.viet ? data.id : null} sap={bg.sap} mon={bg.mon} lenhId={bg.lenhId} onClose={dong} onDone={xong} />
        </BocThan>
      )}
      {/* BAN-GIAO-2: chuông "Đã có bàn giao" khi em chưa vào lớp (GV lớp mới chưa xem được hồ sơ em) — đọc phiếu theo lệnh tại trang lớp. */}
      {bgLenh > 0 && <BanGiaoPanel docLenh={bgLenh} onClose={() => doiThamSo({ 'ban-giao': null })} onDone={() => {}} />}
      {bgGv !== null && (
        <BocThan k={{ loai: 'ban_giao_gv', id: bgGv }} onXoa={() => { setBgGv(null); xong(); }}>
          <BanGiaoGvPanel id={bgGv} onClose={() => setBgGv(null)} onDone={xong} />
        </BocThan>
      )}
      {(viec === 'thong-tin' || viec === 'phan-cong') && (
        <ThongTinLopPanel lop={data} phan={viec === 'phan-cong' ? 'phan-cong' : null} onClose={dong} onDone={xong} oMo={viec === 'phan-cong' ? oPc : null}
          onChuyenTiep={thuong && data.viewer.coTheChuyenTiep ? () => moViec('chuyen-tiep') : undefined} />
      )}
      {viec === 'xuat-mt' && (
        <NganXuatTest onDong={dong} lich={thuong ? null : { branchId: data.branchId, classIds: [data.id] }}
          diem={{ khung: thuong ? 'thuong' : 'ft', lop: { id: data.id, ma: data.code }, chiNhanh: data.branchId,
            thoiGianMacDinh: { kieu: 'dot', dot: [...(thuong ? DOT_XUAT_THUONG : DOT_XUAT_FT)] } }} />
      )}
      {viec === 'xoa-lop' && <XoaLopPanel classId={data.id} classCode={data.code} onClose={dong} />}
      {viec === 'ket-thuc-lop' && (
        <KetThucLopPanel classId={data.id} classCode={data.code} onClose={dong} onDone={xong}
          diTiep={thuong && data.viewer.coTheChuyenTiep ? { nhan: t('Cuối khoá…'), onChon: () => { dong(); moViec('chuyen-tiep'); } } : undefined} />
      )}
      {viec === 'mo-lai-lop' && (
        /* HL-17: bỏ `tab=tong-ket` trước khi tải lại — lớp mở lại không còn tab Tổng kết (hết 404 nền). */
        <MoLaiLopPanel classId={data.id} classCode={data.code} chiNhanh={data.branchName} ketThuc={data.finishedAt ? ngay(data.finishedAt) : null} onClose={dong}
          onDone={() => { if (params.get('tab') === 'tong-ket') doiThamSo({ tab: null }); xong(); }} />
      )}
      {viec === 'sua-hoc-vien' && <SuaCaLopPanel classId={data.id} onClose={dong} onDone={xong} />}
      {viec === 'hoc-vien' && (
        <IntakePanel defaultClass={{ id: data.id, code: data.code }} onClose={dong} onDone={xong} />
      )}
    </div>
  );
}

/** Đợt 50a: lớp không có Test mà Head chưa thêm bài nào → không khối điểm, không lối Nhập điểm. */
const chuaCoBai = (d: HoSoLop) => !!d.khongCoTest && !d.coBai;

/**
 * KHỐI "ĐIỂM TEST CỦA LỚP" — CHỈ LỚP THƯỜNG (Đợt 42b: lớp Fast Track xem và sửa ở bảng Mock Test, nhập cả đợt ở trang Test) (PR-DL, mockup `mockup-diem-theo-lop-2026-10-04.html` #v-lop) — cuối hồ sơ lớp, GẬP SẴN + nhớ trạng thái (chủ SP 23/10; trước: mở sẵn PR-OV3a):
 * hàng tiêu đề + MỘT chip "MT2 còn 3 ô trống" (lượt mở sẵn của `danhSachLuot`); bấm hàng tiêu đề thu gọn (CA2-10: không ghi chữ "bấm để…"). Bảng `DiemTheoLop gon` tải khi khối mở.
 */
function KhoiDiemLop({ classId, mo, onDoi, yeuCau }: { classId: number; mo: boolean; onDoi: () => void; yeuCau: { seq: number; luot: string | null; loc?: 'trong' | 'cu' } | null }) {
  const ds = useApi<DanhSachLuot>(duongDiemTheoLuot(classId), [classId]);
  const l = ds.data?.luot.find((x) => x.ma === ds.data?.macDinh);
  /* OV-10b: TVV / CX không nhập điểm — điểm vẫn hiện (chỉ đọc), bỏ chip "còn n ô trống". */
  const vai = vaiXemHocVien(useSession().session?.roles);
  /* Đã mở một lần thì giữ bảng gắn, thu gọn chỉ ẩn — gỡ bảng sẽ mất ô đang gõ / hộp lý do đang mở. */
  const [daMo, setDaMo] = useState(mo);
  if (mo && !daMo) setDaMo(true);
  return (
    <section className="card">
      <h2 className="m-0 text-[14px] font-semibold text-slate-100">
        <button id="khoi-diem-lop-nut" type="button" aria-expanded={mo} aria-controls="khoi-diem-lop-bang" onClick={onDoi}
          className="flex w-full min-h-[44px] scroll-mt-4 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl px-3 py-3 text-left sm:px-4">
          <MuiChev noi mo={mo} />
          <span>{t('Điểm Test của lớp')}</span>
          {l && l.oTrong > 0 && vai !== 'tvv' && vai !== 'cx' && <Nhan tone="muted">{t('{dot} còn {n} ô trống', { dot: dich(nhanLuotTuan(l)), n: l.oTrong })}</Nhan>}
        </button>
      </h2>
      <div id="khoi-diem-lop-bang" hidden={!mo} className="px-3 pb-3 sm:px-4 sm:pb-4">
        {daMo && <DiemTheoLop classId={classId} gon chonMon luotBanDau={yeuCau?.luot ?? undefined} locBanDau={yeuCau?.loc} yeuCau={yeuCau} />}
      </div>
    </section>
  );
}
