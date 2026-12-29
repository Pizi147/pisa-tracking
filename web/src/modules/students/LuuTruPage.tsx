import { useEffect, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Card, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Nhan } from '../../ui/Nhan.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { theoChiNhanh } from '../../ui/theoChiNhanh.ts';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { BranchFilter, useChiNhanhMacDinh } from '../../ui/Filters.tsx';
import { MoLaiLopPanel } from '../classes/XoaKetThucLopPanel.tsx';
import { DaXoaAdmin } from '../platform/DaXoaAdmin.tsx';
import { OChon, ThanhChonNhieu, useChonNhieu } from './chonNhieuHocVien.tsx';
import { useQuayLaiHoc } from './QuayLaiHoc.tsx';
import { danhDauXong, quayLaiLo, type KetQuaEm } from './quayLaiLo.ts';
import { NHAN_HOAN_TAC, hoanTacTrangThai, type LoaiHoanTac } from './hangLoatEm.ts';
import { NHAN_VIEC_QUAN_LY, NHOM_VIEC, NHOM_VIEC_LABEL, duongHoSoHocVien, ngay, tuanLich, type NhomViec } from '@shared/domain/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { NhomLuuTru } from './NhomLuuTru.tsx';
import { DanhSachLuuTru } from '../congViec/DanhSachViec.tsx';
import { useDaXong } from '../congViec/useDaXong.ts';
import { dich, t } from '@shared/i18n/index.ts';
const SuaThongTinMotEm = lazyHop(() => import('./StudentManagePanel.tsx').then((x) => x.SuaThongTinMotEm));
const PanelQuaHan30 = lazyHop(() => import('../cham/PanelQuaHan30.tsx').then((x) => x.PanelQuaHan30));
const HopTamDungKetThuc = lazyHop(() => import('./HopTamDungKetThuc.tsx').then((x) => x.HopTamDungKetThuc));

type LopLuuTru = {
  id: number; code: string; ma: string | null; tenChuongTrinh: string | null;
  chiNhanh: string; branchId: number; gvcn: string | null; soHvTungHoc: number; finishedAt: string | null;
  /** PR-LUI-b: nút "Mở lại" (Quản lý của lớp / Quản trị). */
  coTheMoLai: boolean;
  /** Chủ SP 12/11: nhóm Fast Track · Lớp thường. */
  ft: boolean;
};
type HocVienLuuTru = {
  id: number; studentCode: string; fullName: string; lopCuoi: string | null; lopCuoiId: number | null; chiNhanh: string | null; branchId: number | null;
  archivedAt: string; cycleIdCuoi: number | null;
  /** P7 (k5): em Tạm dừng (giữ chỗ lớp) hay Kết thúc học — cả hai ở Lưu trữ; một nút Quay lại học. */
  trangThai: 'tam-dung' | 'ket-thuc'; loTrinh: string | null; coTheQuayLai: boolean;
  /** N224 lệch 8: Tạm dừng ↔ Kết thúc học ngay ở dòng (máy chủ `quyenTrangThai`, cùng cổng POST status). */
  coTheDoiTrangThai: boolean;
  /** SUA-NHO-QUYEN: "Sửa thông tin" (email, liên hệ) em Tạm dừng — máy chủ tính cùng cổng PATCH. */
  coTheSuaThongTin: boolean;
  /** N224 ⑦: nút "Hoàn tác" cố định — việc vào Lưu trữ còn đảo được + người xem được hoàn tác (máy chủ `hoanTacDuoc`). */
  hoanTac: LoaiHoanTac | null;
  /** N224 ⑩: hẹn Quay lại học tới tuần (Thứ Hai) — chữ dưới trạng thái; sửa / huỷ ở nút Quay lại học. */
  henQuayLai?: string | null;
};
type DuLieuLuuTru = { lop: LopLuuTru[]; hocVien: HocVienLuuTru[]; phamVi: { chiNhanh: number | null } };

type TabLuuTru = 'lop' | 'hv' | 'xoa' | 'viec';
/** GD-16 (mockup ⑩ L1, L2): hàng dải nhóm trong bảng (Fast Track / Lớp thường, hoặc lớp cuối) — dòng giả của `Bang` (`hang-nhom-lop`, mẫu BangLuotPanel). */
type DaiNhom = { dai: string; n: number; khoa: string; href?: string; donVi: 'lop' | 'em' };
const laDai = (h: object): h is DaiNhom => 'dai' in h;

/**
 * KHU LƯU TRỮ (PR-LT, Q16/Q22, chủ sản phẩm 23/09) — lớp đã kết thúc · học viên đã lưu trữ,
 * ẩn khỏi Học viên & Lớp mặc định nhưng vẫn tra cứu được ở đây. P7 (N11, mockup V6 `trang-thai-hv.html` k5): em Tạm dừng cũng ở đây (nhãn
 * "Tạm dừng · Có thể quay lại"), MỘT nút Quay lại học cho cả hai loại (thay Bỏ lưu trữ + Học lại); chọn nhiều → "Quay lại học · n em".
 * Q-RL2b: tab Học viên có thêm khối "Đã xoá" (thùng rác 30 ngày, `DaXoaAdmin loai="hoc_vien"`).
 */
export default function LuuTruPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const [params, setParams] = useSearchParams();
  const tab: TabLuuTru = (['hv', 'xoa', 'viec'] as const).find((k) => k === params.get('tab')) ?? 'lop';
  const cnUrl = params.get('cn') ?? params.get('branchId');
  const macDinh = useChiNhanhMacDinh();
  const branchId = cnUrl ? Number(cnUrl) : macDinh;
  const q = params.get('q') ?? '';
  const [draftQ, setDraftQ] = useState(q);
  const loc = q.trim();
  const [moLai, setMoLai] = useState<LopLuuTru | null>(null);
  const [suaEm, setSuaEm] = useState<HocVienLuuTru | null>(null);
  const [doiTt, setDoiTt] = useState<HocVienLuuTru | null>(null);
  /* PR-LUI-b → P7: "Chọn nhiều học viên" — thanh dính đáy "Quay lại học · n em"; từng em đi đúng hướng máy chủ chọn (`useQuayLaiHoc`). */
  const chon = useChonNhieu();

  /* Dựa trên params MỚI NHẤT (ref) — không phải `params` của lần vẽ cũ (react-router 6 cũng đóng băng bản của `setParams(fn)`):
     timer debounce 300 ms không đè tab / chi nhánh vừa chọn. */
  const paramsMoi = useRef(params);
  paramsMoi.current = params;
  const setParam = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(paramsMoi.current);
    for (const [k, v] of Object.entries(patch)) { if (v === null || v === '') next.delete(k); else next.set(k, v); }
    paramsMoi.current = next;
    setParams(next, { replace: true });
  };

  /* `q` đổi từ ngoài (Back / Forward) → ô gõ theo; `q` do chính ô gõ vừa đẩy lên thì không đè chữ đang gõ tiếp. */
  const qDaGui = useRef(q);
  useEffect(() => { if (q !== qDaGui.current) { qDaGui.current = q; setDraftQ(q); } }, [q]);
  useEffect(() => {
    const t = setTimeout(() => { if (draftQ !== q) { qDaGui.current = draftQ; setParam({ q: draftQ || null }); } }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQ]);

  const qs = (() => {
    const s = new URLSearchParams();
    if (q.trim()) s.set('q', q.trim());
    if (branchId) s.set('branchId', String(branchId));
    return `/hoc-vien-lop/luu-tru?${s.toString()}`;
  })();
  const { data, loading, error, reload, cu } = useApi<DuLieuLuuTru>(qs, [], { giuCu: true });
  /* GD-16: số tab "Đã xoá" khi mở trang (+1 câu); danh sách thùng rác chỉ nạp khi bấm tab (`DaXoaAdmin` gắn ở tab đó). */
  const demXoa = useApi<{ n: number }>(`/thung-rac/dem?loai=hoc_vien,viec${branchId ? `&branchId=${branchId}` : ''}`);   // PR-03 (K3-10): + việc tay đã xoá (người giao khôi phục được)

  /* L24 (XM-10, mockup v35 f0 – f4): tab Công việc — việc ĐÃ XONG cũ hơn 30 ngày của tôi (hoặc GV `nguoi` từ Công việc), chỉ tải khi mở tab. Tìm (ô chung)
     + Ngày hoàn thành Từ – Đến lọc ở máy chủ; `dem` = số khớp từng nhóm (ô nhóm); danh sách chỉ của nhóm đang chọn, "Xem thêm" theo lượt. */
  const tu = params.get('tu') ?? '', den = params.get('den') ?? '';
  const nhomUrl = NHOM_VIEC.find((k) => k === params.get('nhom')) ?? null;
  const [nhomTu, setNhomTu] = useState<NhomViec | null>(null);
  const nhom: NhomViec = nhomUrl ?? nhomTu ?? NHOM_VIEC[0];
  const qsViec = (() => {
    const s = new URLSearchParams({ cu: '1', nhom });
    if (q.trim()) s.set('q', q.trim());
    if (tu) s.set('tu', tu);
    if (den) s.set('den', den);
    if (params.get('nguoi')) s.set('nguoi', params.get('nguoi')!);
    if (params.get('lopViec')) s.set('lop', params.get('lopViec')!);
    return `/my-work/da-xong?${s}`;
  })();
  const viec = useDaXong(tab === 'viec' ? qsViec : null);
  /* Chưa chọn nhóm: nhóm đầu CÓ việc (mockup f0) — lượt đầu đếm cả bốn nhóm, chỉ đổi nhóm (thêm một lượt) khi nhóm đầu rỗng. */
  useEffect(() => {
    if (nhomUrl || !viec.dem || (viec.dem[nhom] ?? 0) > 0) return;
    const k = NHOM_VIEC.find((x) => (viec.dem![x] ?? 0) > 0);
    if (k) setNhomTu(k);
  }, [viec.dem]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* 41a (N484): bài test quá 30 ngày chưa chấm, đủ phạm vi của người xem (tab này không có ô chi nhánh). */
  const qua30 = useApi<{ n: number }>(tab === 'viec' ? '/cham/qua-30-ngay' : null);
  const [mo30, setMo30] = useState(false);
  const tongViec = viec.dem ? Object.values(viec.dem).reduce((a, b) => a + b, 0) : null;
  const tuCv = params.get('nguon') === 'cv';

  /*
   * U02 (SUA-RA-1311, đề bài 13/11): kết quả "Quay lại học · n em" TỪNG EM nằm lại ở thanh chọn (khe `dongTren`, mẫu OV-13d) sau khi toast tắt:
   * "Xong n/m · Cần chọn lớp: … · Xử lý tiếp · Không lưu được: … · Thử lại". Xử lý tiếp mở đúng panel của em đầu (cùng `useQuayLaiHoc` một em); Thử lại
   * chỉ gửi các em lỗi. Bỏ chọn / tắt chọn nhiều = bỏ kết quả.
   */
  const [ketQua, setKetQua] = useState<KetQuaEm[] | null>(null);
  const dangXuLy = useRef<number | null>(null);   // em mở panel từ "Xử lý tiếp" — panel xong thì đánh dấu xong
  const quayLai = useQuayLaiHoc(() => {
    const id = dangXuLy.current;
    if (id != null) {
      dangXuLy.current = null;
      setKetQua((k) => (k ? danhDauXong(k, id) : k));
      if (chon.chon.has(id)) chon.doi(id);
    }
    reload();
  });
  useEffect(() => { if (!chon.bat) setKetQua(null); }, [chon.bat]);
  /* N224 ⑦ (bấm nhầm): Hoàn tác cố định ở dòng — làm ngay (đường lui: làm lại việc đó), một em một lúc. */
  const [dangHoanTac, setDangHoanTac] = useState<number | null>(null);
  const hoanTacEm = async (s: HocVienLuuTru) => {
    if (!s.hoanTac || dangHoanTac != null) return;
    setDangHoanTac(s.id);
    try {
      const canhBao = await hoanTacTrangThai(s.id, s.hoanTac);
      toast.push(canhBao ? 'error' : 'ok', canhBao ? `${s.fullName}: ${t('Đã hoàn tác')} · ${dich(canhBao)}` : t('{ten}: Đã hoàn tác', { ten: s.fullName }));
    } catch (e: any) {
      toast.push('error', e?.message ? `${s.fullName}: ${dich(e.message)}` : t('Không lưu được — thử lại.'));
    } finally { setDangHoanTac(null); reload(); }
  };
  /* Chọn nhiều: em quay lại được một bấm (lớp cũ còn chạy) làm ngay; em cần chọn lớp / lộ trình làm tiếp từng em — không đoán thay người dùng. */
  const [dangChay, setDangChay] = useState(false);
  const dangChayRef = useRef(false);   // chặn bấm lặp trước khi state kịp vẽ lại
  /** `thuLai`: chỉ gửi lại các em lỗi, giữ kết quả các em khác của lần trước. */
  const quayLaiNhieu = async (ids: number[], thuLai = false) => {
    if (dangChayRef.current) return;
    dangChayRef.current = true; setDangChay(true);
    try {
      const kq = await quayLaiLo(ids, (id) => data?.hocVien.find((x) => x.id === id)?.fullName ?? `#${id}`, api, thuLai ? ketQua ?? [] : []);
      const xong = kq.filter((x) => x.tt === 'xong' && ids.includes(x.id)).map((x) => x.id);
      for (const k of ['/students', '/hoc-vien-lop', '/classes', '/my-work']) invalidate(k);
      /* Em đã xong rời danh sách chọn; em chưa xong (cần chọn lớp, lỗi, đóng hộp xác nhận) vẫn được chọn để làm tiếp. */
      const chuaXong = [...new Set([...kq.filter((x) => x.tt !== 'xong').map((x) => x.id), ...ids.filter((id) => !kq.some((x) => x.id === id))])];
      if (chuaXong.length) chon.tatCa(chuaXong, true); else chon.bo();
      setKetQua(kq.some((x) => x.tt !== 'xong') ? kq : null);
      reload();
      if (xong.length) {
        toast.hoanTac(t('Đã cho {n} HV quay lại học', { n: xong.length }), async () => {
          let ok = 0; let loiDau = '';
          for (const id of xong) { try { await api.post(`/students/${id}/hoan-tac-quay-lai`, {}); ok++; } catch (e: any) { loiDau ||= e.message; } }
          for (const k of ['/students', '/hoc-vien-lop', '/classes']) invalidate(k);
          setKetQua(null);
          reload();
          if (ok) toast.push('ok', ok === xong.length ? t('Đã hoàn tác') : t('Đã hoàn tác {ok}/{n}', { ok, n: xong.length }));
          if (loiDau) toast.push('error', loiDau);
        }, { key: `quay-lai-nhieu:${xong.join(',')}` });
      }
    } finally { dangChayRef.current = false; setDangChay(false); }
  };

  const dongKetQua = (() => {
    if (!ketQua) return null;
    const chonLop = ketQua.filter((x) => x.tt === 'chon-lop');
    const loi = ketQua.filter((x) => x.tt === 'loi');
    const dau = chonLop[0];
    return (
      <>
        <b className="tabular-nums text-slate-100">{t('Xong {n}/{m}', { n: ketQua.filter((x) => x.tt === 'xong').length, m: ketQua.length })}</b>
        {dau && (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="text-slate-300">· {t('Cần chọn lớp / lộ trình')}: {chonLop.map((x) => x.ten).join(', ')}</span>
            <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={dangChay || quayLai.dangMo === dau.id}
              onClick={() => { dangXuLy.current = dau.id; void quayLai.mo({ id: dau.id, ten: dau.ten, lop: data?.hocVien.find((x) => x.id === dau.id)?.lopCuoi ?? null }); }}>
              {t('Xử lý tiếp · {ten}', { ten: dau.ten })}
            </button>
          </span>
        )}
        {loi.length > 0 && (
          <span className="inline-flex flex-wrap items-center gap-1.5">
            <span className="text-late">· {t('Không lưu được')}: {loi.map((x) => (x.loi ? `${x.ten} (${dich(x.loi)})` : x.ten)).join(', ')}</span>
            <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={dangChay} onClick={() => void quayLaiNhieu(loi.map((x) => x.id), true)}>{t('Thử lại')}</button>
          </span>
        )}
        <span className="flex-1" />
        <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" aria-label={t('Đóng kết quả')} onClick={() => setKetQua(null)}>✕</button>
      </>
    );
  })();

  /* GD-16 (lời 37): chia theo chi nhánh — dải "tên · n lớp / n em"; ô Xem một chi nhánh → chỉ dải đó (máy chủ đã lọc). Thứ tự trong dải GIỮ máy chủ. */
  const cnLop = theoChiNhanh(data?.lop ?? [], (l) => ({ id: l.branchId, ten: l.chiNhanh }));
  const cnHv = theoChiNhanh(data?.hocVien ?? [], (s) => (s.branchId != null ? { id: s.branchId, ten: s.chiNhanh ?? '—' } : null));
  const dauCn = (ten: string, dem: string) => (
    <h2 className="m-0 flex items-baseline gap-2 text-[14px] font-bold text-slate-100">{ten}<span className="text-[13px] font-normal tabular-nums text-slate-400">{dem}</span></h2>
  );
  const nhanDai = (h: DaiNhom) => (
    <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap text-[14px] font-bold text-[color:var(--text)]">
      {h.href ? <Link to={h.href} className="link">{h.dai}</Link> : h.dai}<span className="text-[13px] font-medium text-faint">{h.donVi === 'lop' ? t('{n} lớp', { n: h.n }) : t('{n} HV', { n: h.n })}</span>
    </span>
  );
  /* Lớp: trong chi nhánh dải Fast Track → Lớp thường (máy chủ đã xếp FT trước, số to trước). */
  const hangLop = (ds: LopLuuTru[]): (LopLuuTru | DaiNhom)[] => [{ ten: 'Fast Track', ft: true }, { ten: t('Lớp thường'), ft: false }]
    .flatMap((g) => { const xs = ds.filter((l) => l.ft === g.ft); return xs.length ? [{ dai: g.ten, n: xs.length, khoa: `dai-${g.ft ? 'ft' : 'thuong'}`, donVi: 'lop' as const }, ...xs] : []; });
  /* Học viên: trong chi nhánh dải lớp cuối (mã lớp là link · n em); em chưa học lớp nào là dải cuối (máy chủ xếp cuối). */
  const hangHv = (ds: HocVienLuuTru[]): (HocVienLuuTru | DaiNhom)[] => {
    const m = new Map<string, HocVienLuuTru[]>();
    for (const s of ds) { const k = s.lopCuoiId != null ? String(s.lopCuoiId) : 'chua'; (m.get(k) ?? m.set(k, []).get(k)!).push(s); }
    return [...m].flatMap(([k, xs]) => [{ dai: xs[0].lopCuoi ?? t('Chưa học lớp nào'), n: xs.length, khoa: `dai-${k}`, href: k === 'chua' ? undefined : `/hoc-vien/lop/${k}`, donVi: 'em' as const }, ...xs]);
  };
  const nutLop = (l: LopLuuTru) => (
    <span className="inline-flex gap-2 max-sm:w-full">
      <Link to={`/hoc-vien/lop/${l.id}?tab=tong-ket`} className="btn btn-sm min-h-[44px] no-underline sm:min-h-0 max-sm:flex-1">{t('Tổng kết')}</Link>
      {/* Chỗ nút giữ cố định để cột thẳng (mockup L1). */}
      {l.coTheMoLai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0 max-sm:flex-1" onClick={() => setMoLai(l)}>{t('Mở lại')}</button> : <span aria-hidden className="inline-block w-[64px] max-sm:hidden" />}
    </span>
  );
  const nutHv = (s: HocVienLuuTru) => chon.bat ? null : (
    /* N224 ⑧ (PTA 14/12, "cột cân hết bề ngang"): ≥ 640 mỗi nút một ô cố định, cùng thứ tự Tổng kết · Sửa thông tin · Kết thúc học / Tạm dừng · Hoàn tác ·
       Quay lại học — một hàng, thẳng cột giữa các dòng; không có nút thì ô trống. Bề rộng ô = nút tiếng Việt đo ở 1440 (+ 2 px). 375: xếp như cũ. */
    <span className="inline-flex flex-wrap justify-end gap-2 max-sm:w-full sm:inline-grid sm:grid-cols-[80px_108px_105px_82px_104px] sm:[&>*]:justify-center">
      {s.cycleIdCuoi != null
        ? <Link to={duongHoSoHocVien(s.id, { tongKet: s.cycleIdCuoi })} className="btn btn-sm min-h-[44px] no-underline sm:min-h-0 max-sm:flex-1">{t('Tổng kết')}</Link>
        /* N224 ⑧ (chủ SP 15/12, lệch mockup L2): em chưa có khoá học — không nút, ô trống. */
        : <span aria-hidden className="max-sm:hidden" />}
      {s.coTheSuaThongTin ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0 max-sm:flex-1" onClick={() => setSuaEm(s)}>{NHAN_VIEC_QUAN_LY.info}</button> : <span aria-hidden className="max-sm:hidden" />}
      {/* N224 lệch 8: đổi Tạm dừng ↔ Kết thúc học tại chỗ (hộp sẵn có, có Hoàn tác) — em Tạm dừng → Kết thúc học, em Kết thúc → Tạm dừng. */}
      {s.coTheDoiTrangThai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0 max-sm:flex-1" onClick={() => setDoiTt(s)}>{s.trangThai === 'tam-dung' ? t('Kết thúc học') : t('Tạm dừng')}</button> : <span aria-hidden className="max-sm:hidden" />}
      {s.hoanTac ? (
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0 max-sm:flex-1" aria-label={`${NHAN_HOAN_TAC[s.hoanTac]} · ${s.fullName}`} title={NHAN_HOAN_TAC[s.hoanTac]}
          disabled={dangHoanTac === s.id} onClick={() => void hoanTacEm(s)}>{dangHoanTac === s.id ? t('Đang lưu…') : t('Hoàn tác')}</button>
      ) : <span aria-hidden className="max-sm:hidden" />}
      {/* N224 ⑥: Tạm dừng = Kết thúc học — cùng một nút, cùng kiểu. */}
      {s.coTheQuayLai && (
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0 max-sm:flex-1" disabled={quayLai.dangMo === s.id}
          onClick={() => { dangXuLy.current = null; void quayLai.mo({ id: s.id, ten: s.fullName, lop: s.lopCuoi }); }}>{t('Quay lại học')}</button>
      )}
    </span>
  );
  const ttHv = (s: HocVienLuuTru) => s.henQuayLai ? (
    <span className="inline-flex flex-col items-start gap-1">{ttNhan(s)}<span className="whitespace-nowrap text-xs text-slate-300">{t('Hẹn quay lại · {tuan}', { tuan: tuanLich(s.henQuayLai, homNay) })}</span></span>
  ) : ttNhan(s);
  const ttNhan = (s: HocVienLuuTru) => <Nhan tone={s.trangThai === 'tam-dung' ? 'doing' : 'soon'}>{s.trangThai === 'tam-dung' ? t('Tạm dừng · Có thể quay lại') : t('Kết thúc học')}</Nhan>;
  const tenHv = (s: HocVienLuuTru) => (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      {chon.bat && s.coTheQuayLai && <OChon chon={chon} id={s.id} ten={s.fullName} />}
      {/* OV-13f (Q8): không in mã học viên — mockup L2 vẽ mã dưới tên → KHÁC theo luật đã chốt. */}
      <Link to={`/hoc-vien/${s.id}`} className="ten-hv ten-ho-so khong-mui">{s.fullName}</Link>
    </span>
  );
  const COT_LOP: CotBang[] = [
    { key: 'lop', nhan: t('Lớp'), kieu: 'ten', linhHoat: true, rong: 200 },
    { key: 'trinhDo', nhan: t('Trình độ'), kieu: 'chu', rong: 160 },
    { key: 'gvcn', nhan: t('GVCN'), kieu: 'chu', rong: 200 },
    { key: 'hv', nhan: t('HV từng học'), kieu: 'so', rong: 120 },
    { key: 'ketThuc', nhan: t('Kết thúc'), kieu: 'chu', rong: 140 },
    { key: 'nut', nhan: '', kieu: 'nut', rong: 200 },
  ];
  const COT_HV: CotBang[] = [
    { key: 'hv', nhan: t('Học viên'), kieu: 'ten', linhHoat: true, rong: 240 },
    { key: 'tt', nhan: t('Trạng thái'), kieu: 'chu', rong: 210 },
    { key: 'lt', nhan: t('Lộ trình'), kieu: 'chu', rong: 100 },
    { key: 'tu', nhan: t('Từ ngày'), kieu: 'chu', rong: 120 },
    { key: 'nut', nhan: '', kieu: 'nut', rong: 540 },
  ];

  return (
    <div className="page space-y-3">
      <div>
        {/* AUDIT-1611 A2-17 (mockup ⑩ L1): cùng dáng nút "‹ nguồn" có viền (`nut-ve`) như hồ sơ GV / HV. */}
        {/* L24: đến từ Công việc ("Tìm trong Lưu trữ ›") → quay lại đúng nguồn (bộ lọc, nhóm, vị trí cuộn) bằng lịch sử; mở thẳng link thì về Công việc. */}
        {tuCv
          ? <button type="button" className="nut-ve" onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate('/cong-viec'))}><span aria-hidden>‹</span><span>{t('Công việc')}</span></button>
          : <button type="button" className="nut-ve" onClick={() => navigate('/hoc-vien')}><span aria-hidden>‹</span><span>{t('Danh sách học sinh')}</span></button>}
      </div>
      {/* GD-16 (mockup ⑩ L1): một hàng — "Lưu trữ" · Xem (ô chi nhánh; tự ẩn khi chỉ một chi nhánh) · ô tìm bên phải; 375 một cột. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="m-0 text-xl font-bold text-slate-100">{t('Lưu trữ')}</h1>
        {/* Ô chi nhánh chung (D3 `OChiNhanh`: nhãn trong ô, tự ẩn khi chỉ một chi nhánh) — mockup ghi "Xem"; giữ một mẫu mọi trang. */}
        {/* L24: tab Công việc là việc của một người (máy chủ không lọc chi nhánh) — không ô chi nhánh. */}
        {tab !== 'viec' && <BranchFilter branchId={branchId} onBranch={(id) => setParam({ cn: id ? String(id) : null, branchId: null })} />}
        {/* L24 (mockup v35 f0): kính lúp trong ô như ô tìm Công việc. */}
        <label className="relative w-full sm:ml-auto sm:w-80">
          <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 fill-none stroke-current text-dim" strokeWidth={1.6} strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          <input type="search" className="field w-full pl-8" aria-label={t('Tìm')} placeholder={tab === 'viec' ? t('Tìm trong Lưu trữ…') : t('Tìm tên, mã học viên hoặc mã lớp…')}
            value={draftQ} onChange={(e) => setDraftQ(e.target.value)} />
        </label>
      </div>

      <HangTab panelId="luu-tru-ds" ariaLabel={t('Lưu trữ')} value={tab} onChange={(k) => setParam({ tab: k === 'lop' ? null : k })}
        tabs={[
          { key: 'lop', label: t('Lớp đã kết thúc'), so: data?.lop.length },
          { key: 'hv', label: t('Học viên đã lưu trữ'), so: data?.hocVien.length },
          /* L24 (mockup v35 f0): Công việc trước Đã xoá; số chỉ khi đã mở tab (không gọi thêm lượt khi vào trang). */
          { key: 'viec', label: t('Công việc'), so: tongViec },
          /* GD-16 (mockup ⑩ L4): "Đã xoá" có số; rỗng vẫn hiện số 0. */
          { key: 'xoa', label: t('Đã xoá'), so: demXoa.data?.n ?? null },
        ]} />

      {tab === 'viec' && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <span className="text-[13px] font-semibold text-dim max-sm:basis-full">{t('Ngày hoàn thành')}</span>
          <span className="min-w-0 flex-1 sm:w-[150px] sm:flex-none"><ONgay loc kieu="ngay" value={tu} toiDa={den || null} ariaLabel={t('Hoàn thành từ ngày')} gon nutTrong onChange={(v) => setParam({ tu: v || null })} /></span>
          <span aria-hidden className="text-faint">–</span>
          <span className="min-w-0 flex-1 sm:w-[150px] sm:flex-none"><ONgay loc kieu="ngay" value={den} toiThieu={tu || null} ariaLabel={t('Hoàn thành đến ngày')} gon nutTrong onChange={(v) => setParam({ den: v || null })} /></span>
          {(tu || den) && <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={() => setParam({ tu: null, den: null })}>{t('Bỏ ngày')}</button>}
          {params.get('lopViec') && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" aria-label={t('Bỏ lọc lớp')} title={t('Bỏ lọc lớp')}
            onClick={() => setParam({ lopViec: null, maLop: null })}>{params.get('maLop') ?? t('Một lớp')} <span aria-hidden>✕</span></button>}
        </div>
      )}
      {tab === 'viec' && !!qua30.data?.n && (
        <button type="button" className="card flex min-h-[44px] w-full items-center gap-1.5 px-4 text-left text-[14px] font-semibold text-[color:var(--accent)] hover:bg-[color:var(--accent-soft)]" onClick={() => setMo30(true)}>{t('Bài quá 30 ngày')} · {t('{n} bài', { n: qua30.data.n })} ›</button>
      )}
      {mo30 && <PanelQuaHan30 onDong={() => setMo30(false)} />}
      {tab === 'viec' && (
        <NhomLuuTru panelId="luu-tru-viec" value={nhom} onChange={(k) => setParam({ nhom: k })}
          nhom={NHOM_VIEC.map((k) => ({ key: k, nhan: NHOM_VIEC_LABEL[k], so: viec.dem ? viec.dem[k] ?? 0 : null, mo: !!viec.dem && !viec.dem[k] }))} />
      )}
      {error && tab !== 'xoa' && tab !== 'viec' && <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />}
      {loading && !data && tab !== 'xoa' && tab !== 'viec' && <Skeleton rows={6} />}
      <div id="luu-tru-ds" role="tabpanel" aria-label={t('Lưu trữ')} className={cu ? 'dang-tai-lai space-y-4' : 'space-y-4'} aria-busy={cu || undefined}>
      {data && tab === 'lop' && (
        data.lop.length === 0
          ? <Card><Empty title={loc ? t('Không có lớp khớp "{loc}"', { loc }) : t('Chưa có lớp nào kết thúc')} /></Card>
          : cnLop.map((g) => (
            <section key={g.khoa} aria-label={g.ten} className="space-y-1.5">
              {dauCn(g.ten, t('{n} lớp', { n: g.ds.length }))}
              <Bang<LopLuuTru | DaiNhom> ten={`${t('Lớp đã kết thúc')} · ${g.ten}`} khoa={(h) => (laDai(h) ? h.khoa : h.id)} hang={hangLop(g.ds)} deu cot={COT_LOP}
                lopHang={(h) => (laDai(h) ? 'hang-nhom-lop' : '')}
                oCua={(h, c) => {
                  if (laDai(h)) return c.key === 'lop' ? nhanDai(h) : null;
                  if (c.key === 'lop') return <Link to={`/hoc-vien/lop/${h.id}`} className="link font-bold">{h.code}</Link>;
                  if (c.key === 'trinhDo') return h.tenChuongTrinh ?? h.ma ?? '—';
                  if (c.key === 'gvcn') return h.gvcn ? <span className="text-slate-400">{h.gvcn}</span> : <span className="text-slate-500">—</span>;
                  if (c.key === 'hv') return h.soHvTungHoc;
                  if (c.key === 'ketThuc') return h.finishedAt ? ngay(h.finishedAt) : '—';
                  return nutLop(h);
                }}
                theRieng={(h) => (laDai(h) ? nhanDai(h) : (
                  <div className="grid gap-1.5">
                    <div className="flex items-baseline gap-2"><Link to={`/hoc-vien/lop/${h.id}`} className="link text-[14px] font-bold">{h.code}</Link><span className="text-[13px] text-dim">{h.tenChuongTrinh ?? h.ma ?? ''}</span><span className="ml-auto text-[13px] tabular-nums text-dim">{h.finishedAt ? ngay(h.finishedAt) : '—'}</span></div>
                    <div className="text-[13px] text-dim">{[h.gvcn, t('{n} HV', { n: h.soHvTungHoc })].filter(Boolean).join(' · ')}</div>
                    {nutLop(h)}
                  </div>
                ))} />
            </section>
          ))
      )}
      {data && tab === 'hv' && (
        data.hocVien.length === 0
          ? <Card><Empty title={loc ? t('Không có học viên khớp "{loc}"', { loc }) : t('Chưa có học viên nào được lưu trữ')} /></Card>
          : <>
              <div className="flex items-center gap-2 text-sm text-dim">
                <span><b className="tabular-nums text-slate-100">{data.hocVien.length}</b> {t('học viên')}</span>
                {data.hocVien.some((s) => s.coTheQuayLai) && (
                  <button type="button" aria-pressed={chon.bat} onClick={chon.batTat}
                    className={`btn btn-sm ml-auto min-h-[44px] sm:min-h-0 ${chon.bat ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent)]' : ''}`}>{t('Chọn nhiều học viên')}</button>
                )}
              </div>
              {cnHv.map((g) => (
                <section key={g.khoa} aria-label={g.ten} className="space-y-1.5">
                  {dauCn(g.ten, t('{n} HV', { n: g.ds.length }))}
                  <Bang<HocVienLuuTru | DaiNhom> ten={`${t('Học viên đã lưu trữ')} · ${g.ten}`} khoa={(h) => (laDai(h) ? h.khoa : h.id)} hang={hangHv(g.ds)} deu cot={COT_HV}
                    lopHang={(h) => (laDai(h) ? 'hang-nhom-lop' : chon.chon.has(h.id) ? 'bg-[color:var(--accent-soft)]' : '')}
                    oCua={(h, c) => {
                      if (laDai(h)) return c.key === 'hv' ? nhanDai(h) : null;
                      if (c.key === 'hv') return tenHv(h);
                      if (c.key === 'tt') return ttHv(h);
                      if (c.key === 'lt') return h.loTrinh ? <span className="whitespace-normal">{`FT ${h.loTrinh}`}</span> : <span className="text-slate-500">—</span>;
                      if (c.key === 'tu') return <span className="tabular-nums">{ngay(h.archivedAt)}</span>;
                      return nutHv(h);
                    }}
                    theRieng={(h) => (laDai(h) ? nhanDai(h) : (
                      <div className="grid gap-1.5">
                        <div className="flex items-start gap-2">{tenHv(h)}<span className="ml-auto">{ttHv(h)}</span></div>
                        <div className="text-[13px] text-dim">{[h.loTrinh ? `FT ${h.loTrinh}` : null, ngay(h.archivedAt)].filter(Boolean).join(' · ')}</div>
                        {nutHv(h)}
                      </div>
                    ))} />
                </section>
              ))}
            </>
      )}
      {tab === 'viec' && <div id="luu-tru-viec" role="tabpanel" aria-label={NHOM_VIEC_LABEL[nhom]}><DanhSachLuuTru tai={viec} tim={loc} onOpen={(it) => navigate(it.href)} /></div>}
      {tab === 'xoa' && <DaXoaAdmin loai="hoc_vien" taiCung="hoc_vien,viec" loc={loc} branchId={branchId} onDoi={() => { demXoa.reload(); reload(); }} />}
      {tab === 'xoa' && <DaXoaAdmin loai="viec" taiCung="hoc_vien,viec" loc={loc} branchId={branchId} onDoi={() => { demXoa.reload(); invalidate('/mgmt-tasks'); }} />}
      {data && tab === 'hv' && (
        <ThanhChonNhieu chon={chon} viec={[{ key: 'quay-lai', nhan: t('Quay lại học') }]} dangChay={dangChay} dongTren={dongKetQua} onViec={() => void quayLaiNhieu([...chon.chon])} />
      )}
      </div>
      {quayLai.panels}
      {suaEm && (
        <SuaThongTinMotEm viec="info" studentId={suaEm.id} studentName={suaEm.fullName} lop={suaEm.lopCuoi}
          onClose={() => setSuaEm(null)} onDone={() => setSuaEm(null)} />
      )}
      {doiTt && (
        <HopTamDungKetThuc em={[{ id: doiTt.id, ten: doiTt.fullName }]} lop={doiTt.lopCuoi} tamDungDuoc={false} chiTamDung={doiTt.trangThai === 'ket-thuc'}
          onClose={() => setDoiTt(null)} onDone={reload} />
      )}
      {moLai && (
        <MoLaiLopPanel classId={moLai.id} classCode={moLai.code} chiNhanh={moLai.chiNhanh} ketThuc={moLai.finishedAt ? ngay(moLai.finishedAt) : null}
          onClose={() => setMoLai(null)} onDone={reload} />
      )}
    </div>
  );
}
