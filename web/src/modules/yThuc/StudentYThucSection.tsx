import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { BoLocDoan, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { TEN_GHI_NHAN_XU_LY, VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, bacDu, laDongLs, ngayNgan, ngayTheoGioVN, quaHanChiXem, type BadgeTab, type ViolationCategory } from '@shared/domain/index.ts';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham } from './ChiTietViPham.tsx';
import type { CoordTurn } from './PhoiHopSosSection.tsx';
import { HopTinhHinh, NoiDungTinhHinh, daXuLyTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { BacNguoi, DaThuHoi, KetQuaHopDong, NutKhoiPhucLan, BangLs31, DauCot31, DongLuot31, DongYt31, MO_LAN, OBuoc31, ODaXuLy31, OVanDe, badgeCho, nhanLanCho, vpOCua, type DongLs31, type VpO } from './DongYt31.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { TabNho } from './BangLan.tsx';
import { duongYThucHv, lamMoiYThuc, lamMoiYThucCua, type BaoPhLan, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type ViPhamV4, type YThucHocVien } from './kieu.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { HanNgan } from '../../ui/hanNgan.ts';
import { moBuocChung } from './moBuocChung.ts';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
import { BadgeDuKien } from '../../ui/BadgeDuKien.tsx';
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/** Lọc lịch sử theo loại — Vi phạm (đã ghi nhận, lần xử lý, thu hồi) · Nhắc nhở. Tình hình có bảng riêng ở tab 2 (PR-D). */
type LocLs = 'tat-ca' | 'vi-pham' | 'nhac-nho';
type XuLyDong = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
/** Vi phạm còn chờ GVCN (không tính đang trong đề xuất chờ QL). */
const CHO_GV = new Set(['moi', 'can_xu_ly', 'qua_han']);
const LINK = 'link inline-flex min-h-[30px] appearance-none items-center border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]';
const THE = 'min-w-0 overflow-clip rounded-[10px] border';
const DAU_THE = 'flex min-h-12 flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 py-1.5 max-sm:px-3';
/** Vạch vàng mép trái đầu thẻ: thẻ còn dòng chờ. */
const VANG = 'shadow-[inset_3px_0_0_rgb(var(--soon-rgb))]';
const VACH = { borderColor: 'var(--line)', background: 'var(--surface)' };
/** N126 ③: nhãn bậc ngắn RP1 · WL1 · RP4+M — một hàm chung (`bacNgan`). */
const tenBac = (n: string) => bacDu(dich(n));
/** Người của một vi phạm đã khép ở bước ghi: nhắc nhở → người ghi; ghi nhận → người bấm Chỉ ghi nhận (GVCN tự ghi → người ghi). */
const nguoiVp = (x: Extract<DongThoiGianYt, { loai: 'vi-pham' }>) => (x.chiNhac ? x.nguoiGhi : x.xemBoi ?? x.nguoiGhi);
/** Người báo tình hình; lượt TVV hỏi GVCN ghi rõ. */
const nguoiTh = (x: TinhHinhView) => <span>{x.nguoiGui}{x.chieu === 'tvv_gvcn' && <span className="text-dim"> · {t('TVV hỏi')}</span>}</span>;
/** Số trên tab con: có dòng tới hạn → badge màu, không thì viên mờ. */
const soTab = (so: number, badge: BadgeTab | null) => (badge ? { badge } : { so: so || null });

/**
 * TAB `Ý THỨC & PHỐI HỢP` CỦA HỒ SƠ HV — PR-D (mockup `thiet-ke/v44` D1–D5, N280 ④ + N289): hai tab con, đúng tên hồ sơ lớp.
 *   "Vi phạm / Nhắc nhở": Cấp bậc · VI PHẠM ĐANG CHỜ (mọi dòng có cờ `dangCho` của máy chủ; bấm dòng bung Tuyến) · LỊCH SỬ VI PHẠM (phần còn lại,
 *     xem HẾT — dòng lớp / lộ trình cũ mờ + nhãn lớp, N126 ㉖b). Một vi phạm chỉ hiện một nơi; đã vào lần xử lý thì ở dòng của lần.
 *   "Tình hình học tập": TÌNH HÌNH ĐANG MỞ (nút Hỏi / Báo ở đầu thẻ) · PHỐI HỢP SOS (một dòng một lượt + Tuyến, N91) · LỊCH SỬ TÌNH HÌNH.
 * Tên bước mở panel việc 60 % (danh sách "Việc cần làm" của hồ sơ — `MoViecBuoc`); không trong danh sách người xem → panel Ý thức sẵn có theo quyền (giữ nút cũ).
 * Thông báo / việc mở `?tab=y-thuc&mo=xu-ly` → panel Xác nhận xử lý; `&sub=tinh-hinh` / `&sub=phoi-hop` → tab con Tình hình học tập.
 */
/** N63 ⑤: BPXL không xem Ý thức — tab hồ sơ chỉ còn Phối hợp (việc Xếp lịch họp Meeting của BPXL ở đây). */
export function PhoiHopHocVien({ studentId, thuong }: { studentId: number; thuong: boolean }) {
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  return <KhoiPhoiHop coord={coord} ten={thuong ? t('Phối hợp') : t('Phối hợp SOS')} />;
}

/** PHỐI HỢP SOS (v31 b2–b3 — không gập): "Phối hợp SOS · n lượt" · "Hiện lượt đã xong" / "Chỉ lượt chưa xong" · mỗi lượt một dòng + Tuyến. */
function KhoiPhoiHop({ coord, ten }: {
  coord: { data?: { rows: CoordTurn[]; chuoiTuyen?: Record<number, TomTuyen> } | null; error?: { message: string } | null; reload: () => void };
  ten: string;
}) {
  const [xong, setXong] = useState(false);
  const rows = coord.data?.rows ?? [];
  const coXong = rows.some((r) => r.summary.complete);
  const ds = rows.filter((r) => xong || !r.summary.complete);
  const nhanLuot = (r: CoordTurn) => (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span>{r.nhanDot ?? `MT${r.attemptNo}`}</span>
      {r.sosLevel !== null && <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh />}
    </span>
  );
  return (
    <section className={THE} style={VACH} aria-label={ten}>
      <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}>
        <h3 className="m-0 text-[16px] font-bold text-[color:var(--text)]">{ten}</h3>
        {ds.length > 0 && <span className="text-[13px] tabular-nums text-dim">{t('{n} lượt', { n: ds.length })}</span>}
        <span className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
          {coXong && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-pressed={xong} onClick={() => setXong((x) => !x)}>{xong ? t('Chỉ lượt chưa xong') : t('Hiện lượt đã xong')}</button>}
        </span>
      </div>
      {(coord.error ? <LoiTaiNho chu={t('Không tải được Phối hợp.')} onRetry={coord.reload} className="px-4 py-3" />
        : !coord.data ? <div className="px-4 py-3"><Skeleton rows={3} /></div>
        : !ds.length ? <p className="m-0 px-4 py-3 text-sm text-dim max-sm:px-3"><span aria-hidden className="text-ok">✓ </span>{rows.length ? t('Không có lượt nào chưa xong.') : ten === t('Phối hợp') ? t('Chưa có lượt Phối hợp.') : t('Chưa có lượt Phối hợp SOS.')}</p>
        : <div className="-mt-px">{ds.map((r) => {
            const tom = coord.data!.chuoiTuyen?.[r.attemptId];
            return tom ? <DongLuot31 key={r.attemptId} ten={nhanLuot(r)} tom={tom} />
              : <div key={r.attemptId} className="flex min-h-12 items-center gap-4 border-t px-4 py-2 text-sm max-sm:px-3" style={{ borderColor: 'var(--line)' }}><b className="font-semibold">{nhanLuot(r)}</b><span className="text-[13px] text-dim">{t('{label} việc xong', { label: r.summary.label })}</span></div>;
          })}</div>)}
    </section>
  );
}

export function StudentYThucSection({ studentId, loTrinh, thuong: thuongVao }: {
  studentId: number;
  /** N304: lộ trình trên địa chỉ hồ sơ. */
  loTrinh?: number | null;
  /** Lớp thường: "Phối hợp" (không có chữ SOS); FT: "Phối hợp SOS". Không truyền thì tự biết từ chuỗi em đang học (panel Công việc). */
  thuong?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  /* N126 ㉖b: xem HẾT lịch sử (bỏ "Lộ trình | Cả lịch sử") — dòng ngoài chuỗi hiện mờ + nhãn lớp. Cùng URL đầu hồ sơ (một request). */
  const { data: d, error, loading, reload } = useApi<YThucHocVien>(duongYThucHv(studentId, loTrinh), [studentId, loTrinh]);
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  const [loc, setLoc] = useState<LocLs>('tat-ca');
  const [nhomVp, setNhomVp] = useState('');
  const [baoPh, setBaoPh] = useState<{ viecId: number; han: string } | null>(null);
  /** PR4 (ĐB-1): việc người khác mà người xem có quyền — panel việc v30 (`viecCuaBuoc`). */
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const [lsVua, setLsVua] = useState<number[]>([]);
  const khoiPhucLan = useKhoiPhucLan(() => reload());
  const [dangKp, setDangKp] = useState(false);
  /* Hộp mô tả + tệp của MỘT vi phạm (v31 a2b) — neo ở dòng vi phạm vừa bấm. */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null> } | null>(null);
  const dauRef = useRef<HTMLElement>(null);
  const [hop, setHop] = useState<{ che: CheDoHop; neo: RefObject<HTMLElement | null> } | null>(null);
  const neoBao = useRef<HTMLButtonElement>(null);
  const neoHoi = useRef<HTMLButtonElement>(null);
  /* AUDIT-1611 A1-17: vừa ghi nhắc nhở → nền "vừa" ở dòng mới (Đang chờ; quá 30 ngày thì Lịch sử). */
  const { mo, panels } = usePanelYThuc({ onDone: (x) => { reload(); if (x?.chiNhac && x.ids.length) { setLoc('tat-ca'); setLsVua(x.ids); } } });

  useEffect(() => {
    const moGi = params.get('mo');
    if (!moGi) return;
    if (moGi === 'xu-ly') mo({ loai: 'xu-ly', studentId });
    const xl = Number(params.get('xl')) || null;
    if (moGi === 'da-thuc-hien' && xl) mo({ loai: 'xem', id: xl });   // N278 ② (PR-70): link cũ "Đã thực hiện" → xem lần xử lý
    const p = new URLSearchParams(params); p.delete('mo'); p.delete('xl');
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get('mo'), studentId]);
  /* PR-D: hai tab con như hồ sơ lớp; `sub=phoi-hop` (chuông, việc cũ) mở tab Tình hình học tập — Phối hợp SOS nằm ở đó. */
  const phan: 'vi-pham' | 'tinh-hinh' = params.get('sub') === 'tinh-hinh' || params.get('sub') === 'phoi-hop' ? 'tinh-hinh' : 'vi-pham';
  const setPhan = (k: 'vi-pham' | 'tinh-hinh') => {
    const q = new URLSearchParams(params);
    if (k === 'tinh-hinh') q.set('sub', k); else q.delete('sub');
    setParams(q, { replace: true });
  };

  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !d) return <Skeleton rows={5} />;

  const lamMoi = () => { lamMoiYThucCua({ studentIds: [studentId] }); reload(); };

  const thuong = thuongVao ?? d.chuoi.nhan === 'lớp thường';
  const tenPhoiHop = thuong ? t('Phối hợp') : t('Phối hợp SOS');
  const vpO = (v: ViPhamV4): VpO => vpOCua({ ...v, ngay: v.occurredOn, nhom: v.categoryLabel });
  const vpTheoId = new Map<number, VpO>(d.viPham.map((v) => [v.id, vpO(v)]));
  for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && !vpTheoId.has(x.id)) vpTheoId.set(x.id, { ...vpOCua({ id: x.id, ngay: x.ngay, ten: x.viPham, nhom: x.nhom }), mon: x.mon ?? null });
  /* N126 ㉖b: lớp của vi phạm (dòng ngoài chuỗi hiện nhãn lớp). */
  /* Lịch sử ghi nhóm ("BTVN ×2"), đang chờ ghi đủ tên (v44 D1). */
  const nhomVpCua = new Map(d.viPham.map((v) => [v.id, v.categoryLabel || v.ten] as const));
  const lopVp = new Map(d.viPham.map((v) => [v.id, v.classCode] as const));
  const vpCua = (ids: readonly number[]) => ids.map((id) => vpTheoId.get(id)).filter((v): v is VpO => !!v).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const khoiPhuc = async (x: XuLyDong) => { setDangKp(true); try { await khoiPhucLan({ id: x.id, studentId, nhan: x.nhan }); } finally { setDangKp(false); } };
  /* N406 ②: khôi phục vi phạm đã xoá (Thùng rác 30 ngày) — xoá lại được như mọi vi phạm. */
  const khoiPhucVp = async (x: NonNullable<YThucHocVien['daXoa']>[number]) => {
    setDangKp(true);
    try { await api.post(`/thung-rac/${x.thungRacId}/khoi-phuc`); lamMoiYThuc(); invalidate('/thung-rac'); toast.push('ok', t('Đã khôi phục')); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
    finally { setDangKp(false); }
  };
  const xls = d.dongThoiGian.filter((x): x is XuLyDong => x.loai === 'xu-ly');
  const xlTheoId = new Map(xls.map((x) => [x.id, x]));
  const moVp = (v: VpO, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut } }));
  const khoangNgay = (ds: VpO[]) => {
    const n = ds.map((v) => v.ngay).sort();
    if (!n.length) return '';
    return n[0] === n[n.length - 1] ? ngayNgan(n[0]) : `${ngayNgan(n[0]).slice(0, 2)}–${ngayNgan(n[n.length - 1])}`;
  };
  const tvvLine = (b: BaoPhLan | null | undefined): { nhan: string; chu: ReactNode } | null => !b ? null
    : { nhan: 'TVV', chu: b.trangThai === 'xong' ? `${t('đã báo PH')} ${b.ngay ? ngayNgan(b.ngay) : ''}`.trim() : b.trangThai === 'bo' ? t('bỏ việc') : t('chưa báo PH') };

  /* ---------------- Mở bước khi việc không trong "Việc cần làm" của người xem: PR4 — CÙNG panel việc v30 theo quyền (giữ nút cũ trong panel) ---------------- */
  const baoPhCua = new Map<number, BaoPhLan>([...xls.flatMap((x) => [x.baoPh, x.baoLai]).filter((b): b is BaoPhLan => !!b).map((b) => [b.id, b] as const)]);
  const thTheoId = new Map(d.tinhHinh.map((x) => [x.id, x]));
  const moRieng = (v: { loai: string; id: number; han?: string | null }): (() => void) | null => {
    const moViec = (cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: studentId, ten: d.ten }, lop: { id: null, code: null }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage && !d.deXuat ? moViec() : null;
    if (v.loai === 'bao_ph') { const b = baoPhCua.get(v.id); return b?.coTheGhi || b?.coTheSuaHan ? () => setBaoPh({ viecId: b.id, han: b.han }) : null; }
    if (v.loai === 'tinh_hinh') {
      const x = thTheoId.get(v.id);
      if (x?.coTheTraLoi) return moViec(x.noiDung);
      if (x?.baoPh?.coTheGhi) return () => setBaoPh({ viecId: x.baoPh!.id, han: x.han ?? homNay });
    }
    /* KC-3 (N126 ①): loại khác (Trao đổi với PH · Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). */
    if (v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { id: studentId, ten: d.ten, lop: null }, (w) => setViecMo(w), (chu) => toast.push('error', chu));
  };

  /* ---------------- Vi phạm đang chờ: chờ GVCN quyết (một dòng) · mỗi lần xử lý còn việc · mỗi ghi nhận / nhắc nhở ---------------- */
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  /* P1 G3-1: chỉ quá hạn "xem" (không vi phạm bắt buộc) → như Mới (Đã xem). */
  const batBuoc = (d.nhom === 'bat_buoc' || d.nhom === 'qua_han') && !quaHanChiXem(d.nhom, d);
  const choVp = d.viPham.filter((v) => CHO_GV.has(v.trangThai)).map((v): VpO => ({ ...vpO(v), vua: lsVua.includes(v.id) })).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const th = d.hang.thuHoi?.cho ? d.hang.thuHoi : null;
  type Dong = { key: string; ngay: string; nhom: { nhan: string; chua?: boolean; nhat?: boolean; ds: VpO[] }; xl: { nhan?: string; chu: ReactNode }[]; tom: TomTuyen | null; cuoi?: ReactNode; nut?: ReactNode };
  const dong: Dong[] = [];
  if (choVp.length) {
    const tomEm = tomCua('vi_pham', `em${studentId}`);
    const coViec = !!tomEm && !tomEm.ketThuc && tomEm.soDang > 0;
    const nutXem = !coViec && d.canManage && !d.deXuat && !batBuoc && (
      <span className="flex flex-wrap gap-2 px-4 pb-2.5 max-sm:px-3">
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'xu-ly', studentId })}>{TEN_GHI_NHAN_XU_LY}</button>{/* N246: chỉ chờ GVCN quyết (`!batBuoc`) */}
      </span>
    );
    const chu = d.hang.tuChoi ? <>{t('Head từ chối')} {tenBac(d.hang.tuChoi.nhan)}</> : batBuoc ? <>{t('Lần này')}: <b className="font-semibold">{tenBac(d.keTiep.nhan)}</b></> : null;
    dong.push({ key: 'cho', ngay: khoangNgay(choVp), nhom: { nhan: t('Chờ xử lý'), chua: true, ds: choVp }, xl: chu ? [{ chu }] : [], tom: coViec ? tomEm : null, cuoi: nutXem || undefined });
  }
  for (const x of xls.filter((m) => m.dangCho)) {
    const tvv = tvvLine(x.baoPh);
    dong.push({ key: `xl${x.id}`, ngay: ngayNgan(x.ngay), nhom: { nhan: nhanLanCho(x), ds: vpCua(x.viPhamIds) }, tom: tomCua('vi_pham', String(x.id)),
      xl: [{ chu: <BacNguoi bac={x.status === 'thu_hoi' || x.status === 'cho_duyet' ? null : tenBac(x.nhan)}>{x.status === 'cho_duyet' && <BadgeDuKien nhan={x.nhan} />}{x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} /> : x.nguoi ?? d.gvcn}{th?.id === x.id && <span className="text-dim">{t('xin thu hồi')}</span>}</BacNguoi> }, ...(tvv ? [tvv] : [])] });
  }
  for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && x.dangCho && x.trangThai === 'da_ghi_nhan') {
    dong.push({ key: `v${x.id}`, ngay: ngayNgan(x.ngay), nhom: { nhan: !x.chiNhac ? t('Đã ghi nhận') : x.nhacPh ? t('Đang trao đổi PH') : t('Nhắc nhở'), nhat: true, ds: vpCua([x.id]).map((v) => ({ ...v, vua: lsVua.includes(v.id) })) }, xl: [{ chu: <span className="text-faint">{nguoiVp(x)}</span> }], tom: null,
      /* PR-F (N295 ①): ghi nhận rồi vẫn xử lý được — mở form Xử lý, tích sẵn. */
      nut: d.canManage && !x.chiNhac && x.trongChuoi !== false ? <button type="button" className="btn btn-sm mt-1.5 min-h-[44px] sm:min-h-[30px]" aria-label={`${t('Xử lý')} · ${x.viPham}`} onClick={() => mo({ loai: 'xu-ly', studentId, tick: [x.id] })}>{t('Xử lý')}</button> : undefined });
  }
  /* ---------------- Tình hình học tập (GV ↔ TVV) ---------------- */
  const dongTh = d.tinhHinh.filter((x) => x.trangThai === 'mo').map((x) => ({ x, xl: daXuLyTinhHinh(x, homNay), tom: tomCua('tinh_hinh', String(x.id)) }));
  const soLuotMo = (coord.data?.rows ?? []).filter((r) => !r.summary.complete).length;
  const soTh = dongTh.length + soLuotMo;
  const hanTom = (ds: readonly (TomTuyen | null | undefined)[]) => ds.map((x) => x?.dangO);

  /* ---------------- Lịch sử vi phạm (bảng 4 cột; lọc loại · nhóm) ---------------- */
  const loaiCua = (x: DongThoiGianYt): Exclude<LocLs, 'tat-ca'> => (x.loai === 'vi-pham' && x.chiNhac && !x.rutLuc ? 'nhac-nho' : 'vi-pham');
  const dongLs = d.dongThoiGian.filter((x) => laDongLs(x) && (!nhomVp || (x.loai === 'vi-pham' && (x.categories ?? [x.category]).includes(nhomVp))));
  /* "Thiếu bài tập ×3" — tên vi phạm của lần gộp theo tên. */
  const gopTen = (ds: readonly string[]) => [...ds.map(dichDu).reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
  const NUT_LS = `min-h-6 appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-medium text-[color:var(--text)] hover:decoration-current focus-visible:decoration-current max-sm:min-h-11 ${MO_LAN}`;
  const nutVp = (id: number, chu: ReactNode) => (
    <button type="button" className={NUT_LS} aria-expanded={vpMo?.id === id}
      onClick={(e) => { const v = vpTheoId.get(id); if (v) moVp(v, e.currentTarget); }}>{chu}</button>
  );
  const ls = dongLs.filter((x) => loc === 'tat-ca' || loaiCua(x) === loc).map((x): DongLs31 => {
    if (x.loai === 'vi-pham') {
      const nguoi = nguoiVp(x);
      return { key: `v${x.id}`, ngay: x.ngay, vua: lsVua.includes(x.id), cu: x.trongChuoi === false ? lopVp.get(x.id) ?? '' : undefined, viPham: nutVp(x.id, [dichDu(x.nhom || x.viPham), x.mon].filter(Boolean).join(' · ')), baoPh: x.nhacPh?.trangThai === 'xong' && x.nhacPh.ngay ? { ngay: x.nhacPh.ngay } : null,
        daXuLy: <span className="text-dim">{x.rutLuc ? `${t('Đã rút · GV không phản hồi')} · ${ngayNgan(x.rutLuc)}`
          : x.khongXuLy ? `${t('Không xử lý · {ngay}', { ngay: ngayNgan(x.khongXuLy.luc) })} · «${x.khongXuLy.lyDo}»`
          : [x.chiNhac ? t('Nhắc nhở') : t('Đã ghi nhận'), nguoi].filter(Boolean).join(' · ')}</span> };
    }
    const b = x.baoPh;
    return { key: `x${x.id}`, ngay: x.ngay, cu: x.trongChuoi === false ? x.viPhamIds.map((id) => lopVp.get(id)).find(Boolean) ?? '' : undefined,
      viPham: <button type="button" className={NUT_LS} title={t('Xem lần xử lý')} onClick={() => xemXl(x.id)}>{gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds).map((v) => nhomVpCua.get(v.id) ?? v.ten) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>,
      bac: x.status === 'thu_hoi' || x.status === 'cho_duyet' ? null : tenBac(x.nhan), moBac: () => xemXl(x.id),   // N304: lộ trình cũ — đề xuất chờ Head ở Lịch sử, như dòng đang chờ
      daXuLy: x.status === 'thu_hoi' ? <>{/* N313 ② */}<DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} />{x.ketQuaHop && <KetQuaHopDong kq={x.ketQuaHop} />}</>
        : <>{x.status === 'cho_duyet' && <BadgeDuKien nhan={x.nhan} />}<span className="text-[color:var(--text)]">{x.status === 'done' ? x.nguoi : dich(x.statusLabel)}{x.soTep ? <span className="text-dim"> · {t('{soTep} tệp', { soTep: x.soTep })}</span> : null}</span>
        {x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />}{x.ketQuaHop && <KetQuaHopDong kq={x.ketQuaHop} />}</>,
      baoPh: b?.trangThai === 'xong' && b.ngay ? { ngay: b.ngay } : b?.trangThai === 'mo' ? t('chưa báo') : null };
  });
  const lsXoa = (d.daXoa ?? []).filter((x) => (!nhomVp || x.categories.includes(nhomVp)) && (loc === 'tat-ca' || (x.chiNhac ? 'nhac-nho' : 'vi-pham') === loc)).map((x): DongLs31 => ({
    key: `r${x.thungRacId}`, ngay: x.ngay, daXoa: true, baoPh: null, viPham: <span className="text-[13px] text-dim">{[dichDu(x.nhom), x.mon].filter(Boolean).join(' · ')}</span>,
    daXuLy: <><span className="text-dim">{[t('Đã xoá'), x.xoaBoi, ngayNgan(ngayTheoGioVN(x.xoaLuc) ?? x.xoaLuc.slice(0, 10))].filter(Boolean).join(' · ')}</span>
      <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[26px]" disabled={dangKp} aria-label={t('Khôi phục vi phạm {ngay}', { ngay: ngayNgan(x.ngay) })} onClick={() => void khoiPhucVp(x)}>{t('Khôi phục')}</button></> }));
  const lsTh = d.tinhHinh.filter((x) => x.trangThai !== 'mo').map((x): DongLs31 => {
    const lan = x.baoPh?.trangThai === 'xong' ? x.baoPh.lan : null, xl = daXuLyTinhHinh(x, homNay);
    return { key: `th${x.id}`, ngay: ngayTheoGioVN(x.taoLuc) ?? x.taoLuc.slice(0, 10), daXuLy: nguoiTh(x), baoPh: lan ? { ngay: lan.ngay } : null,
      viPham: <span className="grid justify-items-start gap-1"><NoiDungTinhHinh chu={x.noiDung} />{lan ? lan.noiDung && <span className="text-[13px] text-dim">{lan.noiDung}</span> : xl.gv ?? xl.tvv}</span> };
  }).sort((a, b) => b.ngay.localeCompare(a.ngay));

  /* ---------------- Cấp bậc (v31 b1 `.the-bac`) ---------------- */
  const daToi = [...d.dongThang].reverse().find((b) => b.trangThai === 'qua' || b.trangThai === 'khai');
  const ten = tenBac;

  return (
    <HanNgan.Provider value>{/* PTA rà #3047: Ý thức dd/mm/yy như Công việc — cả Tuyến bung trong dòng. */}
    <section ref={dauRef} className="grid scroll-mt-24 gap-3.5 [container-type:inline-size]" aria-label={t('Ý thức & Phối hợp')}>
      <TabNho value={phan} onChange={setPhan}
        muc={[{ key: 'vi-pham', nhan: t('Vi phạm / Nhắc nhở'), ngan: t('Vi phạm'), ...soTab(dong.length, badgeCho(dong.length, hanTom(dong.map((x) => x.tom)), homNay)) },
          { key: 'tinh-hinh', nhan: t('Tình hình học tập'), ngan: t('Tình hình'), ...soTab(soTh, badgeCho(soTh, hanTom([...dongTh.map((x) => x.tom), ...(coord.data?.rows ?? []).filter((r) => !r.summary.complete).map((r) => coord.data?.chuoiTuyen?.[r.attemptId])]), homNay)) }]} />
      {phan === 'tinh-hinh' ? <>
        <section className={`${THE} [container-type:inline-size]`} style={VACH} aria-label={t('Tình hình đang mở')}>
          <div className={`${DAU_THE} ${dongTh.length ? VANG : ''}`} style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 whitespace-nowrap text-[16px] font-bold text-[color:var(--text)]">{t('Tình hình đang mở')}</h3>
            {dongTh.length > 0 && <b className="text-[13px] font-bold tabular-nums text-[color:var(--text)]">{dongTh.length}</b>}
            <span className="ml-auto flex flex-wrap items-center gap-2">
              {d.coTheHoi && <button ref={neoHoi} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]"
                onClick={() => setHop({ neo: neoHoi, che: { loai: 'hoi', em: { id: studentId, ten: d.ten }, gvcn: d.gvcn } })}>{t('Hỏi tình hình')}</button>}
              {d.coTheBao && <button ref={neoBao} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]"
                onClick={() => setHop({ neo: neoBao, che: { loai: 'bao', em: [{ id: studentId, ten: d.ten, tvv: d.tvv }] } })}>{t('Báo tình hình')}</button>}
            </span>
          </div>
          {!dongTh.length ? <p className="m-0 px-4 py-4 text-sm text-dim max-sm:px-3">{t('Không có tình hình đang mở')}</p> : (
            <div className="pb-1 pt-2">
              <DauCot31 ngayO cot={[t('Tình hình'), t('Người báo')]} />
              {dongTh.map(({ x, xl, tom }) => (
                <DongYt31 key={x.id} ngayO={ngayNgan(x.taoLuc)} tom={tom}
                  vanDe={<NoiDungTinhHinh chu={x.noiDung} />}
                  daXuLy={<span className="grid justify-items-start gap-1 text-[13px] text-[color:var(--text)]">{nguoiTh(x)}{xl.gv}{xl.tvv}</span>}
                  buoc={<span className="grid gap-1">{tom ? <OBuoc31 tom={tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>}
                    {x.coTheSua && <SuaRutTh x={x} onSua={(neo) => setHop({ che: { loai: 'sua', x }, neo })} onRut={() => void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(lamMoi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); lamMoi(); }, (e) => toast.push('error', e.message))} />}</span>} />
              ))}
            </div>
          )}
        </section>
        <KhoiPhoiHop coord={coord} ten={tenPhoiHop} />
        <section className={THE} style={VACH} aria-label={t('Lịch sử tình hình')}>
          <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}><h3 className="m-0 text-[16px] font-bold text-[color:var(--text)]">{t('Lịch sử tình hình')}</h3></div>
          <div className="px-4 py-3 max-sm:px-3"><BangLs31 dong={lsTh} ten={t('Lịch sử tình hình')} cot={[t('Tình hình'), t('Người báo')]} rong={t('Chưa có tình hình trong lịch sử.')} /></div>
        </section>
      </> : <>
      <div className="grid items-start gap-3.5 [@container(min-width:960px)]:grid-cols-[minmax(312px,1fr)_minmax(0,3.4fr)]">
        <section className={THE} style={VACH} aria-label={t('Cấp bậc')}>
          <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 whitespace-nowrap text-[16px] font-bold text-[color:var(--text)]">{t('Cấp bậc')}</h3>
            <span className="ml-auto flex flex-wrap items-center gap-2">
              {d.khai?.cho && <span className="text-xs font-semibold text-soon">{t('chờ Head duyệt')}</span>}
              {d.coTheKhai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'khai', studentId })}>{d.bac > 0 ? t('Sửa cấp bậc') : t('Khai cấp bậc')}</button>
                : d.khai && d.canSuaKhai ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => mo({ loai: 'khai', studentId, sua: true })}>{t('Sửa cấp bậc')}</button> : null}
            </span>
          </div>
          <div className="grid gap-3 px-3.5 py-3">
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-baseline gap-1.5"><span className="text-xs font-semibold text-faint">{t('Đã tới')}</span><b className="font-bold">{daToi ? ten(daToi.nhan) : '–'}</b></span>
              <span className="inline-flex items-baseline gap-1.5"><span className="text-xs font-semibold text-faint">{t('Bậc kế')}</span><b className="font-bold">{ten(d.keTiep.nhan)}</b></span>
            </div>
            <ol role="img" aria-label={t('Thang xử lý: đã tới {a}; bậc kế {b}', { a: daToi ? ten(daToi.nhan) : t('chưa có'), b: ten(d.keTiep.nhan) })} className="m-0 flex list-none flex-wrap gap-[3px] p-0">{/* N126 ㉖: 7 mốc một hàng từ 1280 (cột 312 px, chip đệm 4 px). */}
              {d.dongThang.map((b) => {
                const da = b.trangThai === 'qua' || b.trangThai === 'khai', wl = b.kind.startsWith('wl_'), ke = b.trangThai === 'lan-nay';
                return (
                  <li key={b.kind} title={dich(b.nhan)} className={`inline-flex h-6 items-center whitespace-nowrap rounded border px-1 text-xs ${da ? 'font-bold' : 'font-semibold'} ${wl && da ? 'text-late' : da || ke ? 'text-[color:var(--text)]' : wl ? 'font-bold text-dim' : 'text-faint'} ${ke ? 'border-dashed' : ''}`}
                    style={{ borderColor: ke ? 'var(--accent)' : wl && da ? 'rgb(var(--bad-line-rgb))' : da ? 'var(--line-strong)' : 'transparent', background: wl && da ? 'rgb(var(--bad-bg-rgb))' : da ? 'var(--surface-2)' : undefined }}>{ten(b.nhan)}</li>
                );
              })}
            </ol>
            {(d.canRecord || d.suaViPhamCu) && <button type="button" className={`btn w-full justify-center max-sm:h-11 ${d.coTheHoi ? '' : 'btn-primary'}`} onClick={() => mo({ loai: 'ghi', studentId, studentName: d.ten, cycleId: d.chiXem ? loTrinh : null })}>{t('+ Vi phạm / Nhắc nhở')}</button>}
          </div>
        </section>

        <section className={`${THE} [container-type:inline-size]`} style={VACH} aria-label={t('Vi phạm đang chờ')}>
          <div className={`${DAU_THE} ${dong.length ? VANG : ''}`} style={{ borderColor: 'var(--line)' }}>
            <h3 className="m-0 whitespace-nowrap text-[16px] font-bold text-[color:var(--text)]">{t('Vi phạm đang chờ')}</h3>
            {dong.length > 0 && <b className="text-[13px] font-bold tabular-nums text-[color:var(--text)]">{dong.length}</b>}
          </div>
          {!dong.length ? <p className="m-0 px-4 py-4 text-sm text-dim max-sm:px-3">{t('Không có vi phạm đang chờ')}</p> : (
            <div className="pb-1 pt-2">
              <DauCot31 ngayO />
              {dong.map((x) => (
                <DongYt31 key={x.key} ngayO={x.nhom.nhat ? <span className="text-faint">{x.ngay}</span> : x.ngay} tom={x.tom} cuoi={x.cuoi}
                  vanDe={<><OVanDe nhom={[x.nhom]} ngayO={x.ngay} dangMo={vpMo?.id ?? null} onMo={moVp} />{x.nut}</>}
                  daXuLy={<ODaXuLy31 dong={x.xl} />}
                  buoc={x.tom ? <OBuoc31 tom={x.tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section id={`yt-ls-${studentId}`} className={`${THE} scroll-mt-24`} style={VACH} aria-label={t('Lịch sử vi phạm')}>
        <div className={DAU_THE} style={{ borderColor: 'var(--line)' }}><h3 className="m-0 text-[16px] font-bold text-[color:var(--text)]">{t('Lịch sử vi phạm')}</h3></div>
        <div className="px-4 py-3 max-sm:px-3">
          <BangLs31 dong={lsXoa.length ? [...ls, ...lsXoa].sort((a, b) => b.ngay.localeCompare(a.ngay)) : ls}
            loc={<>
              <BoLocDoan v8 ariaLabel={t('Lọc theo loại')} value={loc} onChange={(k) => setLoc(k)}
                /* Gọn một hàng (PTA rà #2450) — số dòng của lựa chọn ở "n lần" ngay cạnh. */
                muc={[{ key: 'tat-ca', nhan: t('Tất cả') }, { key: 'vi-pham', nhan: t('Vi phạm') }, { key: 'nhac-nho', nhan: t('Nhắc nhở') }]} />
              <select className="field h-9 min-h-[44px] w-auto py-1 text-xs sm:min-h-0" aria-label={t('Nhóm vi phạm')} value={nhomVp} onChange={(e) => setNhomVp(e.target.value)}>
                <option value="">{t('Mọi nhóm')}</option>
                {VIOLATION_CATEGORIES.map((c) => <option key={c} value={c}>{dich(VIOLATION_CATEGORY_LABEL[c as ViolationCategory])}</option>)}
              </select>
            </>} />
        </div>
      </section>
      </>}

      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = d.viPham.find((x) => x.id === vpMo.id), o = vpTheoId.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.ten ?? o?.ten}{o?.mon ? ` · ${o.mon}` : ''}</b>
                  <span className="text-xs text-dim">{[o ? ngayNgan(o.ngay) : null, v?.reportedByName].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} chiXem={d.chiXem} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: d.ten }); }}
            onDaXoa={() => { setVpMo(null); reload(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }} />
        </HopNeo>
      )}
      {baoPh && (
        /* Trao đổi với PH tại chỗ (TVV / QL ghi; GVCN sửa hạn) — cùng panel với Công việc và tab lớp. */
        <PanelBaoPhTvv key={baoPh.viecId}
          it={{ viecId: baoPh.viecId, studentId, studentName: d.ten, due: baoPh.han, classCode: null } as unknown as WorkItem}
          onDong={() => setBaoPh(null)} onDaLam={lamMoi} onTiep={null} />
      )}
      {viecMo && <PanelViec key={viecMo.key} it={viecMo} onDong={() => setViecMo(null)} onDaLam={lamMoi} onTiep={null} />}
      {hop && <HopTinhHinh neo={hop.neo} che={hop.che} homNay={homNay} onDong={() => setHop(null)} onXong={reload} />}
      {panels}
    </section>
    </HanNgan.Provider>
  );
}

/** Sửa · Rút tình hình (người hỏi / báo) — giữ thao tác cũ cạnh bước. */
function SuaRutTh({ x, onSua, onRut }: { x: TinhHinhView; onSua: (neo: RefObject<HTMLElement | null>) => void; onRut: () => void }) {
  const neo = useRef<HTMLButtonElement>(null);
  return (
    <span className="flex gap-4">
      <button ref={neo} type="button" className={LINK} aria-label={`${t('Sửa')} · ${t('Tình hình học tập')}`} onClick={(e) => { e.stopPropagation(); onSua(neo); }}>{t('Sửa')}</button>
      <button type="button" className={LINK} aria-label={`${t('Rút')} · ${t('Tình hình học tập')} ${x.id}`} onClick={(e) => { e.stopPropagation(); onRut(); }}>{t('Rút')}</button>
    </span>
  );
}
